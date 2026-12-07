package services

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/dusiburg/kotosoft-id/internal/models"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

func validateRedirectURIs(uris []string) bool {
	for _, u := range uris {
		if !ValidateRedirectURI(u) {
			return false
		}
	}
	return len(uris) > 0
}

func marshalStringSlice(s []string) json.RawMessage {
	if s == nil {
		s = []string{}
	}
	b, _ := json.Marshal(s)
	return b
}

func (s *Service) CreateClient(ctx context.Context, input models.ClientCreateInput) (*models.OAuthClient, string, error) {
	if !validateRedirectURIs(input.RedirectURIs) {
		return nil, "", models.ErrBadRequest
	}

	clientID, err := newOpaqueToken(12)
	if err != nil {
		return nil, "", models.ErrInternal
	}
	rawSecret, err := newOpaqueToken(32)
	if err != nil {
		return nil, "", models.ErrInternal
	}
	hashedSecret, err := HashClientSecret(rawSecret)
	if err != nil {
		return nil, "", models.ErrInternal
	}

	redirectURIsJSON := marshalStringSlice(input.RedirectURIs)
	grantTypesJSON := marshalStringSlice(input.GrantTypes)
	scopesJSON := marshalStringSlice(input.Scopes)

	client, err := s.oauth.CreateOAuthClient(ctx, models.OAuthClient{
		ClientID:     clientID,
		ClientSecret: hashedSecret,
		Name:         input.Name,
		RedirectURIs: redirectURIsJSON,
		GrantTypes:   grantTypesJSON,
		Scopes:       scopesJSON,
		Trusted:      false,
	})
	if err != nil {
		return nil, "", models.ErrInternal
	}

	return client, rawSecret, nil
}

func (s *Service) ListClients(ctx context.Context) ([]models.OAuthClient, error) {
	return s.oauth.ListOAuthClients(ctx)
}

func (s *Service) GetClient(ctx context.Context, id uuid.UUID) (*models.OAuthClient, error) {
	client, err := s.oauth.GetOAuthClientByIDAdmin(ctx, id)
	if err != nil {
		return nil, models.ErrNotFound
	}
	return client, nil
}

func (s *Service) UpdateClient(ctx context.Context, id uuid.UUID, input models.ClientUpdateInput) (*models.OAuthClient, error) {
	client, err := s.oauth.GetOAuthClientByIDAdmin(ctx, id)
	if err != nil {
		return nil, models.ErrNotFound
	}

	if input.Name != nil {
		client.Name = *input.Name
	}
	if input.RedirectURIs != nil {
		if !validateRedirectURIs(*input.RedirectURIs) {
			return nil, models.ErrBadRequest
		}
		client.RedirectURIs = marshalStringSlice(*input.RedirectURIs)
	}
	if input.GrantTypes != nil {
		client.GrantTypes = marshalStringSlice(*input.GrantTypes)
	}
	if input.Scopes != nil {
		client.Scopes = marshalStringSlice(*input.Scopes)
	}
	if input.Trusted != nil {
		client.Trusted = *input.Trusted
	}
	if input.IsActive != nil {
		client.IsActive = *input.IsActive
	}

	updated, err := s.oauth.UpdateOAuthClient(ctx, *client)
	if err != nil {
		return nil, models.ErrInternal
	}
	return updated, nil
}

func (s *Service) DeactivateClient(ctx context.Context, id uuid.UUID) error {
	if err := s.oauth.DeactivateOAuthClient(ctx, id); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.ErrNotFound
		}
		return models.ErrInternal
	}
	return nil
}
