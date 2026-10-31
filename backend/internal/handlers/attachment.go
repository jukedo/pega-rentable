package handlers

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
	"gorm.io/gorm"

	"github.com/jukedo/pega-rentable/backend/internal/models"
)

// UploadAttachment stores the photo of a factura or the screenshot of a transfer.
// Attachments are never required to save a record: the photo can be added later, from
// the office, when there is signal.
func (h *Handler) UploadAttachment(c echo.Context) error {
	ownerType := strings.ToLower(c.FormValue("ownerType"))
	if ownerType != models.OwnerTypeExpense && ownerType != models.OwnerTypeRemuneration {
		return badRequest(c, "El tipo de registro asociado no es válido.")
	}

	ownerID, err := strconv.ParseUint(c.FormValue("ownerId"), 10, 64)
	if err != nil || ownerID == 0 {
		return badRequest(c, "Falta el registro al que pertenece el respaldo.")
	}

	fileHeader, err := c.FormFile("file")
	if err != nil {
		return badRequest(c, "No recibimos ningún archivo.")
	}
	if fileHeader.Size > h.MaxUploadBytes {
		return badRequest(c, fmt.Sprintf("El archivo supera el máximo de %d MB.", h.MaxUploadBytes/(1<<20)))
	}

	mimeType := fileHeader.Header.Get("Content-Type")
	if !isSupportedMimeType(mimeType) {
		return badRequest(c, "Solo aceptamos imágenes o archivos PDF.")
	}

	source, err := fileHeader.Open()
	if err != nil {
		return serverError(c, err)
	}
	defer source.Close()

	if err := os.MkdirAll(h.UploadDir, 0o755); err != nil {
		return serverError(c, err)
	}

	storedName := fmt.Sprintf("%d-%s", time.Now().UnixNano(), filepath.Base(fileHeader.Filename))
	destinationPath := filepath.Join(h.UploadDir, storedName)

	destination, err := os.Create(destinationPath)
	if err != nil {
		return serverError(c, err)
	}
	defer destination.Close()

	if _, err := io.Copy(destination, source); err != nil {
		return serverError(c, err)
	}

	attachment := models.Attachment{
		OwnerType:    ownerType,
		OwnerID:      uint(ownerID),
		FileName:     storedName,
		OriginalName: fileHeader.Filename,
		MimeType:     mimeType,
		SizeBytes:    fileHeader.Size,
	}
	if err := h.DB.Create(&attachment).Error; err != nil {
		return serverError(c, err)
	}

	return c.JSON(http.StatusCreated, attachment)
}

// ServeAttachment returns the stored file itself.
func (h *Handler) ServeAttachment(c echo.Context) error {
	id, err := paramID(c, "id")
	if err != nil {
		return badRequest(c, "Identificador de respaldo inválido.")
	}

	var attachment models.Attachment
	if err := h.DB.First(&attachment, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return notFound(c, "No encontramos ese respaldo.")
		}
		return serverError(c, err)
	}

	return c.File(filepath.Join(h.UploadDir, attachment.FileName))
}

// DeleteAttachment removes the record and the file from disk.
func (h *Handler) DeleteAttachment(c echo.Context) error {
	id, err := paramID(c, "id")
	if err != nil {
		return badRequest(c, "Identificador de respaldo inválido.")
	}

	var attachment models.Attachment
	if err := h.DB.First(&attachment, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return notFound(c, "No encontramos ese respaldo.")
		}
		return serverError(c, err)
	}

	_ = os.Remove(filepath.Join(h.UploadDir, attachment.FileName))
	if err := h.DB.Delete(&models.Attachment{}, id).Error; err != nil {
		return serverError(c, err)
	}
	return c.NoContent(http.StatusNoContent)
}

// loadAttachments fetches the backup documents of a single record.
func (h *Handler) loadAttachments(ownerType string, ownerID uint) []models.Attachment {
	attachments := []models.Attachment{}
	h.DB.Where("owner_type = ? AND owner_id = ?", ownerType, ownerID).Find(&attachments)
	return attachments
}

// deleteAttachmentsOf cleans up the files of a deleted record.
func (h *Handler) deleteAttachmentsOf(ownerType string, ownerID uint) {
	for _, attachment := range h.loadAttachments(ownerType, ownerID) {
		_ = os.Remove(filepath.Join(h.UploadDir, attachment.FileName))
	}
	h.DB.Where("owner_type = ? AND owner_id = ?", ownerType, ownerID).Delete(&models.Attachment{})
}

func isSupportedMimeType(mimeType string) bool {
	return strings.HasPrefix(mimeType, "image/") || mimeType == "application/pdf"
}
