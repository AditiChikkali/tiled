
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { tokenManager } from "../auth/tokenManager";
import { authService } from "../auth/authService";
import {
  Box,
  CircularProgress,
  Typography,
  Alert,
  Button,
  Container,
  Paper,
} from "@mui/material";

export const AuthCallback: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get("code");

      if (!code) {
        setError("No authorization code received");
        return;
      }

      try {
        // For Tiled, the callback shows the refresh token directly
        const refreshToken = code;

        // Exchange refresh token for access token
        const tokens = await authService.refreshSession(refreshToken);

        // Save tokens
        tokenManager.saveTokens(tokens);

        // Redirect to home page
        navigate("/browse", { replace: true });
      } catch (err: any) {
        console.error("OAuth callback error:", err);
        setError(err.message || "Authentication failed");
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  if (error) {
    return (
      <Container maxWidth="sm">
        <Box sx={{ marginTop: 8 }}>
          <Paper elevation={3} sx={{ padding: 4 }}>
            <Alert severity="error" sx={{ mb: 2 }}>
              <Typography variant="h6">Authentication Failed</Typography>
            </Alert>
            <Typography variant="body1" sx={{ mb: 2 }}>
              {error}
            </Typography>
            <Button
              variant="contained"
              fullWidth
              onClick={() => navigate("/login")}
            >
              Back to Login
            </Button>
          </Paper>
        </Box>
      </Container>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        gap: 2,
      }}
    >
      <CircularProgress size={60} />
      <Typography variant="h6">Completing login...</Typography>
      <Typography variant="body2" color="text.secondary">
        Please wait while we authenticate you.
      </Typography>
    </Box>
  );
};