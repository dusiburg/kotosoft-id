package services

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/dusiburg/kotosoft-id/internal/models"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type TokenInfo struct {
	UserID   uuid.UUID
	Scopes   []string
	ClientID uuid.UUID
}

func (s *Service) GetUserByID(ctx context.Context, id uuid.UUID) (*models.User, error) {
	return s.users.GetUserByID(ctx, id)
}

func (s *Service) Register(ctx context.Context, input models.UserRegisterInput) (*models.User, error) {
	email := NormalizeEmail(input.Email)
	if s.users.IsUserExistsByEmail(ctx, email) {
		return nil, models.ErrAlreadyExists
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, models.ErrInternal
	}

	user, err := s.users.CreateUser(ctx, models.User{
		Email:        email,
		PasswordHash: string(hash),
		FirstName:    strings.TrimSpace(input.FirstName),
		SecondName:   strings.TrimSpace(input.SecondName),
		BirthDate:    input.BirthDate,
		Sex:          input.Sex,
	})
	if err != nil {
		return nil, err
	}

	return user, nil
}

func (s *Service) ValidateAccessToken(ctx context.Context, token string) (*TokenInfo, error) {
	token = strings.TrimSpace(token)
	if token == "" {
		return nil, models.ErrUnauthorized
	}

	data, err := s.redis.Get(ctx, accessTokenPrefix+token).Bytes()
	if err != nil {
		return nil, models.ErrUnauthorized
	}

	var info struct {
		UserID   uuid.UUID `json:"user_id"`
		Scopes   []string  `json:"scopes"`
		ClientID uuid.UUID `json:"client_id"`
	}
	if err := json.Unmarshal(data, &info); err != nil {
		return nil, models.ErrUnauthorized
	}

	return &TokenInfo{UserID: info.UserID, Scopes: info.Scopes, ClientID: info.ClientID}, nil
}

func (s *Service) UpdateProfile(ctx context.Context, userID uuid.UUID, input models.UserUpdateInput) (*models.User, error) {
	user, err := s.users.GetUserByID(ctx, userID)
	if err != nil {
		return nil, models.ErrNotFound
	}

	if input.FirstName != "" {
		user.FirstName = input.FirstName
	}

	if input.SecondName != "" {
		user.SecondName = input.SecondName
	}

	if input.BirthDate != nil {
		user.BirthDate = input.BirthDate
	}

	if input.Sex != "" {
		user.Sex = input.Sex
	}

	passwordChanged := false
	if input.Password != "" {
		if input.CurrentPassword == "" || bcryptCompare(user.PasswordHash, input.CurrentPassword) != nil {
			return nil, models.ErrUnauthorized
		}
		hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
		if err != nil {
			return nil, models.ErrInternal
		}
		user.PasswordHash = string(hash)
		passwordChanged = true
	}

	user.UpdatedAt = time.Now()

	updated, err := s.users.UpdateUser(ctx, *user)
	if err != nil {
		return nil, err
	}

	if passwordChanged {
		_ = s.oauth.DeleteRefreshTokensByUserID(ctx, userID)
		s.revokeAllUserAccessTokens(ctx, userID)
	}

	return updated, nil
}

func (s *Service) DeleteProfile(ctx context.Context, userID uuid.UUID, accessToken string) error {
	if err := s.oauth.DeleteRefreshTokensByUserID(ctx, userID); err != nil {
		return models.ErrInternal
	}

	if err := s.users.DeleteUser(ctx, userID); err != nil {
		return models.ErrInternal
	}

	s.revokeAllUserAccessTokens(ctx, userID)
	if accessToken != "" {
		_ = s.redis.Del(ctx, accessTokenPrefix+accessToken).Err()
	}

	return nil
}

func (s *Service) revokeAllUserAccessTokens(ctx context.Context, userID uuid.UUID) {
	userTokensKey := fmt.Sprintf("user_tokens:%s", userID)
	tokens, _ := s.redis.SMembers(ctx, userTokensKey).Result()
	if len(tokens) > 0 {
		keys := make([]string, 0, len(tokens))
		for _, tok := range tokens {
			keys = append(keys, accessTokenPrefix+tok)
		}
		_ = s.redis.Del(ctx, keys...).Err()
	}
	_ = s.redis.Del(ctx, userTokensKey).Err()
}
