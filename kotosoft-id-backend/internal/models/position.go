package models

import (
	"time"

	"github.com/google/uuid"
)

type Permission struct {
	ID          uuid.UUID `db:"id"          json:"id"`
	Code        string    `db:"code"        json:"code"`
	Name        string    `db:"name"        json:"name"`
	Description string    `db:"description" json:"description"`
	CreatedAt   time.Time `db:"created_at"  json:"created_at"`
}

type Position struct {
	ID          uuid.UUID    `db:"id"          json:"id"`
	Code        string       `db:"code"        json:"code"`
	Permissions []Permission `db:"-"           json:"permissions,omitempty"`
	CreatedAt   time.Time    `db:"created_at"  json:"created_at"`
	UpdatedAt   time.Time    `db:"updated_at"  json:"updated_at"`
}

type PositionTranslation struct {
	PositionID  uuid.UUID `db:"position_id" json:"position_id"`
	Locale      string    `db:"locale"      json:"locale"`
	Name        string    `db:"name"        json:"name"`
	Description *string   `db:"description" json:"description,omitempty"`
}

type UserPosition struct {
	ID         uuid.UUID  `db:"id"          json:"id"`
	UserID     uuid.UUID  `db:"user_id"     json:"user_id"`
	PositionID uuid.UUID  `db:"position_id" json:"position_id"`
	AssignedBy *uuid.UUID `db:"assigned_by" json:"assigned_by,omitempty"`
	ValidFrom  time.Time  `db:"valid_from"  json:"valid_from"`
	ValidTo    *time.Time `db:"valid_to"    json:"valid_to,omitempty"`
}

type PositionLocalized struct {
	Code        string       `json:"code"`
	Name        string       `json:"name"`
	Description *string      `json:"description,omitempty"`
	Permissions []Permission `json:"permissions"`
}

type AssignPositionInput struct {
	PositionCode string     `json:"position_code" binding:"required"`
	ValidFrom    time.Time  `json:"valid_from"    binding:"omitempty"`
	ValidTo      *time.Time `json:"valid_to"      binding:"omitempty"`
}

type RevokePositionInput struct {
	PositionCode string `json:"position_code" binding:"required"`
}
