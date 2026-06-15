package models

import (
	"time"

	"github.com/google/uuid"
)

type CitizenshipApplicationStatus string

const (
	StatusPending  CitizenshipApplicationStatus = "pending"
	StatusApproved CitizenshipApplicationStatus = "approved"
	StatusRejected CitizenshipApplicationStatus = "rejected"
)

type CitizenshipApplication struct {
	Id           uuid.UUID                    `db:"id" json:"id"`
	UserId       uuid.UUID                    `db:"user_id" json:"user_id"`
	Status       CitizenshipApplicationStatus `db:"status" json:"status"`
	RegionId     uuid.UUID                    `db:"region_id" json:"region_id"`
	ReviewedBy   *uuid.UUID                   `db:"reviewed_by" json:"reviewed_by,omitempty"`
	ReviewedAt   *time.Time                   `db:"reviewed_at" json:"reviewed_at,omitempty"`
	RejectReason *string                      `db:"reject_reason" json:"reject_reason,omitempty"`
	CreatedAt    time.Time                    `db:"created_at" json:"created_at"`
}

type CreateCitizenshipApplicationInput struct {
	RegionID uuid.UUID `json:"region_id" binding:"required"`
}

type ReviewCitizenshipApplicationInput struct {
	Status       CitizenshipApplicationStatus `json:"status" binding:"required"`
	RejectReason *string                      `json:"reject_reason"`
}
