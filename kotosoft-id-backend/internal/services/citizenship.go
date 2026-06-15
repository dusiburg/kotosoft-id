package services

import (
	"context"

	"github.com/dusiburg/kotosoft-id/internal/models"
	"github.com/dusiburg/kotosoft-id/internal/repositories"
	"github.com/google/uuid"
)

type CitizenshipService struct {
	r *repositories.CitizenshipRepository
}

func NewCitizenshipService(r *repositories.CitizenshipRepository) *CitizenshipService {
	return &CitizenshipService{r: r}
}

func (s *CitizenshipService) GetCitizenshipApplicationByUserId(ctx context.Context, userID uuid.UUID) (*models.CitizenshipApplication, error) {
	application, err := s.r.GetApplicationByUserId(ctx, userID)
	if err != nil {
		return nil, models.ErrInternal
	}
	if application == nil {
		return nil, models.ErrNotFound
	}

	return application, nil
}

func (s *CitizenshipService) CreateCitizenshipApplication(ctx context.Context, userID, regionID uuid.UUID) (*models.CitizenshipApplication, error) {
	exists, err := s.r.GetApplicationByUserId(ctx, userID)
	if err != nil {
		return nil, models.ErrInternal
	}
	if exists != nil {
		return nil, models.ErrAlreadyExists
	}

	application, err := s.r.CreateApplication(ctx, models.CitizenshipApplication{
		UserId:   userID,
		Status:   models.StatusPending,
		RegionId: regionID,
	})
	if err != nil {
		return nil, models.ErrInternal
	}

	return application, nil
}

func (s *CitizenshipService) ReviewCitizenshipApplication(ctx context.Context, applicationID, reviewerID uuid.UUID, input models.ReviewCitizenshipApplicationInput) (*models.CitizenshipApplication, error) {
	if input.Status != models.StatusApproved && input.Status != models.StatusRejected {
		return nil, models.ErrBadRequest
	}
	if input.Status == models.StatusRejected && (input.RejectReason == nil || *input.RejectReason == "") {
		return nil, models.ErrBadRequest.WithMessage("Reject reason is required")
	}

	application, err := s.r.GetApplicationById(ctx, applicationID)
	if err != nil {
		return nil, models.ErrInternal
	}
	if application == nil {
		return nil, models.ErrNotFound
	}
	if application.Status != models.StatusPending {
		return nil, models.ErrBadRequest.WithMessage("Application is not pending")
	}

	rejectReason := input.RejectReason
	if input.Status == models.StatusApproved {
		rejectReason = nil
	}

	if err := s.r.UpdateApplication(ctx, applicationID, input.Status, reviewerID, rejectReason); err != nil {
		return nil, models.ErrInternal
	}

	updated, err := s.r.GetApplicationById(ctx, applicationID)
	if err != nil {
		return nil, models.ErrInternal
	}

	return updated, nil
}
