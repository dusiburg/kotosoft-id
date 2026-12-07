package middleware

import (
	"log"
	"net/http"

	"github.com/dusiburg/kotosoft-id/internal/models"
	"github.com/dusiburg/kotosoft-id/internal/services"
	"github.com/gin-gonic/gin"
)

func RateLimit(
	limiter *services.RateLimiter,
	cfg services.RateLimitConfig,
	keyFn func(c *gin.Context) string,
) gin.HandlerFunc {
	return func(c *gin.Context) {
		key := keyFn(c)

		allowed, remaining, err := limiter.Allow(c.Request.Context(), key, cfg)
		if err != nil {
			log.Printf("rate limiter error for key %s: %v", key, err)
			c.Next()
			return
		}

		c.Header("X-RateLimit-Limit", itoa(cfg.Max))
		c.Header("X-RateLimit-Remaining", itoa(remaining))

		if !allowed {
			c.JSON(http.StatusTooManyRequests, models.ErrTooManyRequests)
			c.Abort()
			return
		}

		c.Next()
	}
}

func LoginKeyFn(c *gin.Context) string {
	return services.LoginRateLimitKey(c.ClientIP())
}

func IPKeyFn(prefix string) func(c *gin.Context) string {
	return func(c *gin.Context) string {
		return prefix + ":" + c.ClientIP()
	}
}

func TokenKeyFn(c *gin.Context) string {
	return "token:" + c.ClientIP()
}

func RevokeKeyFn(c *gin.Context) string {
	return "revoke:" + c.ClientIP()
}

func RefreshKeyFn(c *gin.Context) string {
	return "refresh:" + c.ClientIP()
}

func itoa(n int) string {
	if n < 0 {
		return "0"
	}

	buf := make([]byte, 0, 10)
	if n == 0 {
		return "0"
	}

	for n > 0 {
		buf = append([]byte{byte('0' + n%10)}, buf...)
		n /= 10
	}
	return string(buf)
}
