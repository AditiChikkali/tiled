// components/LoginPage.tsx
import React, { useState, useEffect } from "react";
import { useAuth } from "../../auth/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Alert,
  CircularProgress,
  Divider,
} from "@mui/material";
import LoginIcon from "@mui/icons-material/Login";

export const LoginPage: React.FC = () => {
  const { login, loginWithExternal, isAuthenticated, isLoading, error } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [selectedProvider] = useState("toy"); // Default provider
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect to original destination after login
  useEffect(() => {
    if (isAuthenticated) {
      const from = (location.state as any)?.from?.pathname || "browse";
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(selectedProvider, username, password);
    } catch (err) {
      console.error("Login error:", err);
    }
  };

  const handleExternalLogin = (provider: string) => {
    loginWithExternal(provider);
  };

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          marginTop: 8,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <Paper elevation={3} sx={{ padding: 4, width: "100%" }}>
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            
            <Typography component="h1" variant="h4" gutterBottom>
              Login to Tiled
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Enter your credentials to access the data server
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="username"
              label="Username"
              name="username"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password"
              id="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={isLoading}
              startIcon={isLoading ? <CircularProgress size={20} /> : <LoginIcon />}
            >
              {isLoading ? "Logging in..." : "Login"}
            </Button>
          </Box>

          {/* Optional: External OAuth providers
          <Divider sx={{ my: 2 }}>
            <Typography variant="body2" color="text.secondary">
              OR
            </Typography>
          </Divider> */}

          {/* <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => handleExternalLogin("orcid")}
              disabled={isLoading}
              sx={{
                backgroundColor: "#a6ce39",
                color: "white",
                "&:hover": {
                  backgroundColor: "#8fb82e",
                },
              }}
            >
              Login with ORCID
            </Button>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => handleExternalLogin("google")}
              disabled={isLoading}
            >
              Login with Google
            </Button>
          </Box> */}
        </Paper>
      </Box>
    </Container>
  );
};