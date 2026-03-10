package middleware

import (
	"github.com/dusiburg/kotosoft-id/internal/models"
	"github.com/gin-gonic/gin"
)

func AdminOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		isAdmin, exists := c.Get("is_admin")
		if !exists || !isAdmin.(bool) {
			c.Error(models.ErrForbidden.WithMessage("Admin role required"))
			c.Abort()
			return
		}
		c.Next()
	}
}
