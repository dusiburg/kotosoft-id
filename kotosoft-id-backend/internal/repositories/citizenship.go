package repositories

import (
	"context"
	"errors"

	"github.com/dusiburg/kotosoft-id/internal/models"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type CitizenshipRepository struct {
	db *pgxpool.Pool
}

func NewCitizenshipRepository(db *pgxpool.Pool) *CitizenshipRepository {
	return &CitizenshipRepository{db: db}
}

func (r *CitizenshipRepository) GetApplicationByUserId(ctx context.Context, userID uuid.UUID) (*models.CitizenshipApplication, error) {
	var a models.CitizenshipApplication

	err := r.db.QueryRow(
		ctx,
		`SELECT id, user_id, status, region_id, reviewed_by, reviewed_at, reject_reason, created_at
		 FROM citizenship_applications WHERE user_id = $1`,
		userID,
	).Scan(
		&a.Id, &a.UserId, &a.Status, &a.RegionId,
		&a.ReviewedBy, &a.ReviewedAt, &a.RejectReason, &a.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &a, nil
}

func (r *CitizenshipRepository) GetApplicationById(ctx context.Context, id uuid.UUID) (*models.CitizenshipApplication, error) {
	var a models.CitizenshipApplication

	err := r.db.QueryRow(
		ctx,
		`SELECT id, user_id, status, region_id, reviewed_by, reviewed_at, reject_reason, created_at
		 FROM citizenship_applications WHERE id = $1`,
		id,
	).Scan(
		&a.Id, &a.UserId, &a.Status, &a.RegionId,
		&a.ReviewedBy, &a.ReviewedAt, &a.RejectReason, &a.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &a, nil
}

func (r *CitizenshipRepository) CreateApplication(ctx context.Context, application models.CitizenshipApplication) (*models.CitizenshipApplication, error) {
	err := r.db.QueryRow(
		ctx,
		`INSERT INTO citizenship_applications (user_id, region_id, status)
		 VALUES ($1, $2, $3)
		 RETURNING id, status, created_at`,
		application.UserId, application.RegionId, application.Status,
	).Scan(&application.Id, &application.Status, &application.CreatedAt)
	if err != nil {
		return nil, err
	}

	return &application, nil
}

func (r *CitizenshipRepository) UpdateApplication(ctx context.Context, id uuid.UUID, status models.CitizenshipApplicationStatus, reviewedBy uuid.UUID, rejectReason *string) error {
	_, err := r.db.Exec(ctx, `
		UPDATE citizenship_applications
		SET status = $1, reviewed_by = $2, reviewed_at = now(), reject_reason = $3
		WHERE id = $4
	`, status, reviewedBy, rejectReason, id)

	return err
}
