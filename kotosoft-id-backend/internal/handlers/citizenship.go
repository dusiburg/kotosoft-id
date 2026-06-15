package handlers

import (
	"net/http"

	"github.com/dusiburg/kotosoft-id/internal/models"
	"github.com/dusiburg/kotosoft-id/internal/services"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type CitizenshipHandler struct {
	s *services.CitizenshipService
}

func NewCitizenshipHandler(s *services.CitizenshipService) *CitizenshipHandler {
	return &CitizenshipHandler{s: s}
}

func (h *CitizenshipHandler) GetCitizenshipApplicationByUserId(c *gin.Context) {
	userID := mustUserID(c)

	application, err := h.s.GetCitizenshipApplicationByUserId(c.Request.Context(), userID)
	if err != nil {
		c.Error(err)
		return
	}

	c.JSON(http.StatusOK, application)
}

func (h *CitizenshipHandler) CreateCitizenshipApplication(c *gin.Context) {
	userID := mustUserID(c)

	var input models.CreateCitizenshipApplicationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.Error(models.ErrBadRequest)
		return
	}

	application, err := h.s.CreateCitizenshipApplication(c.Request.Context(), userID, input.RegionID)
	if err != nil {
		c.Error(err)
		return
	}

	c.JSON(http.StatusCreated, application)
}

func (h *CitizenshipHandler) ReviewCitizenshipApplication(c *gin.Context) {
	reviewerID := mustUserID(c)

	applicationID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.Error(models.ErrBadRequest)
		return
	}

	var input models.ReviewCitizenshipApplicationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.Error(models.ErrBadRequest)
		return
	}

	application, err := h.s.ReviewCitizenshipApplication(c.Request.Context(), applicationID, reviewerID, input)
	if err != nil {
		c.Error(err)
		return
	}

	c.JSON(http.StatusOK, application)
}
