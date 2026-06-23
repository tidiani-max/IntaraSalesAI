"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import Link from "next/link";

// ── Intara Sales AI brand colors ─────────────────────────────────────────────
// Navy: #1B2A6B  |  Teal: #2A9D8F

type Step = "phone" | "otp" | "password";

export default function ForgotPasswordPage() {
  const router = useRouter();
  
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showPassConfirm, setShowPassConfirm] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [countdown, setCountdown] = useState(0);

  // Countdown timer for OTP resend limits
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // ── Step 1: Request OTP ────────────────────────────────────────────────────
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      await authApi.forgotPassword({ phone_number: phone });
      
      // If number exists (Backend returns 200), proceed to OTP step and show success toast
      setSuccessMsg("Verification code has been sent!");
      setCountdown(60);
      setStep("otp");
      toast.success("Code sent to WhatsApp! 📱");
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      
      if (status === 404) {
        // AS PER YOUR REQUEST:
        // DO NOT show a toast alert. DO NOT advance to the OTP screen.
        // Simply display a quiet inline message to the user.
        setErrorMsg("This phone number is not registered in our system. Please sign up first.");
      } else {
        // Show generic toast errors only for unexpected issues (e.g., rate limits, server crashes)
        if (status === 429) {
          setErrorMsg("Too many requests. Please try again in an hour.");
        } else if (status === 503) {
          setErrorMsg("Service unavailable. Please try again later.");
        } else {
          setErrorMsg(detail || "An error occurred while sending the code.");
        }
        toast.error("An error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Verify OTP ─────────────────────────────────────────────────────
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      await authApi.verifyResetOtp({
        phone_number: phone,
        code: otp,
      });
      setSuccessMsg("Code verified! Now please set your new password.");
      setStep("password");
      toast.success("Code verified ✓");
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      
      if (status === 400) {
        setErrorMsg("Invalid or expired OTP code. Please try again.");
      } else if (status === 404) {
        setErrorMsg("Account not found.");
      } else if (status === 429) {
        setErrorMsg("Too many attempts. Please wait 10 minutes.");
      } else {
        setErrorMsg(detail || "Verification failed.");
      }
      toast.error("Verification failed");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: Reset Password ─────────────────────────────────────────────────
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (newPassword !== newPasswordConfirm) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);

    try {
      await authApi.resetPassword({
        phone_number: phone,
        otp_code: otp,
        new_password: newPassword,
        new_password_confirm: newPasswordConfirm,
      });

      setSuccessMsg("Password reset successful! ✓");
      toast.success("Success! Redirecting to login...");
      
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || "";
      
      if (status === 403) {
        setErrorMsg("OTP not verified. Please restart the process.");
      } else if (status === 404) {
        setErrorMsg("Account not found.");
      } else if (status === 429) {
        setErrorMsg("Too many attempts. Please try again in 1 minute.");
      } else {
        setErrorMsg(detail || "Failed to reset password.");
      }
      toast.error("Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  // ── Resend OTP Flow ────────────────────────────────────────────────────────
  const handleResendOtp = async () => {
    setErrorMsg("");
    setLoading(true);

    try {
      await authApi.forgotPassword({ phone_number: phone });
      setSuccessMsg("OTP code resent successfully!");
      setCountdown(60);
      toast.success("Code resent! 📱");
    } catch (err: any) {
      toast.error("Failed to resend code");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === "otp") {
      setStep("phone");
      setOtp("");
      setErrorMsg("");
      setSuccessMsg("");
    } else if (step === "password") {
      setStep("otp");
      setNewPassword("");
      setNewPasswordConfirm("");
      setErrorMsg("");
      setSuccessMsg("");
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Baloo+2:wght@400;600;700;800&display=swap');

        .reset-root {
          min-height: 100vh;
          background: linear-gradient(135deg, #111C4E 0%, #1B2A6B 40%, #2A3F8F 100%);
          display: flex; align-items: center; justify-content: center;
          padding: 24px 16px; font-family: 'Nunito', sans-serif;
          position: relative; overflow: hidden;
        }

        .reset-card {
          width: 100%; max-width: 500px;
          background: #fff; border-radius: 28px;
          box-shadow: 0 32px 80px rgba(0,0,0,0.35);
          overflow: hidden; z-index: 1;
          animation: slideUp .5s cubic-bezier(.22,1,.36,1) both;
        }

        @keyframes slideUp { from { opacity:0; transform:translateY(40px); } to { opacity:1; transform:translateY(0); } }

        .reset-header {
          background: linear-gradient(135deg, #1B2A6B, #2A9D8F);
          padding: 36px 32px;
          color: white;
        }

        .reset-header-title {
          font-family: 'Baloo 2', sans-serif;
          font-size: 26px; font-weight: 800;
          margin-bottom: 8px;
        }

        .reset-header-sub {
          font-size: 14px; color: rgba(255,255,255,0.8);
        }

        .reset-content { padding: 40px 32px; }
        .reset-step-indicator {
          display: flex; gap: 8px; margin-bottom: 28px; justify-content: center;
        }

        .reset-step-dot {
          width: 32px; height: 32px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 700;
          background: #E5E7EB; color: #6B7280;
          transition: all .3s;
        }

        .reset-step-dot.active {
          background: linear-gradient(135deg, #1B2A6B, #2A9D8F);
          color: white; transform: scale(1.1);
        }

        .reset-step-dot.done {
          background: #10B981; color: white;
        }

        .reset-field { margin-bottom: 20px; }
        .reset-field label {
          display: block; font-size: 13px; font-weight: 700;
          color: #374151; margin-bottom: 7px;
        }

        .reset-input {
          width: 100%; padding: 14px 16px;
          background: #F9FAFB; border: 2px solid #E5E7EB;
          border-radius: 12px; color: #1B2A6B; font-size: 15px;
          font-weight: 600; outline: none; box-sizing: border-box;
          transition: all .2s;
        }

        .reset-input:focus {
          border-color: #2A9D8F;
          box-shadow: 0 0 0 4px rgba(42,157,143,.12);
        }

        .reset-input.otp-input {
          text-align: center; letter-spacing: 4px;
          font-size: 24px; font-weight: 700;
          font-family: 'Courier New', monospace;
        }

        .reset-pass-wrap { position: relative; }
        .reset-pass-toggle {
          position: absolute; right: 14px; top: 50%;
          transform: translateY(-50%);
          background: none; border: none; cursor: pointer;
          font-size: 18px;
        }

        .reset-btn {
          width: 100%; padding: 16px; margin-top: 16px;
          background: linear-gradient(135deg, #1B2A6B, #2A9D8F);
          border: none; border-radius: 14px; color: #fff;
          font-family: 'Baloo 2', sans-serif; font-size: 16px;
          font-weight: 800; cursor: pointer; transition: transform .15s;
          box-shadow: 0 6px 20px rgba(27,42,107,.35);
        }

        .reset-btn:hover:not(:disabled) { transform: translateY(-2px); }
        .reset-btn:disabled { opacity: .7; cursor: not-allowed; }

        .reset-btn-secondary {
          background: #E5E7EB; color: #1B2A6B;
          box-shadow: none;
        }

        .reset-btn-secondary:hover:not(:disabled) {
          background: #D1D5DB; transform: translateY(-2px);
        }

        .reset-actions {
          display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
          margin-top: 16px;
        }

        .reset-error {
          background: #FEF2F2; color: #B91C1C; padding: 14px 16px;
          border-radius: 12px; font-size: 14px; font-weight: 600;
          margin-bottom: 20px; border: 1px solid #FEE2E2;
          display: flex; align-items: center; gap: 10px;
        }

        .reset-success {
          background: #F0FDF4; color: #15803D; padding: 14px 16px;
          border-radius: 12px; font-size: 14px; font-weight: 600;
          margin-bottom: 20px; border: 1px solid #DCFCE7;
          display: flex; align-items: center; gap: 10px;
        }

        .reset-footer {
          text-align: center; margin-top: 24px; font-size: 14px;
          color: #6B7280;
        }

        .reset-footer a {
          color: #1B2A6B; font-weight: 700; text-decoration: none;
        }

        .reset-resend-btn {
          background: none; border: none; color: #2A9D8F;
          font-weight: 700; cursor: pointer; text-decoration: underline;
          font-size: 14px; margin-top: 12px;
        }

        .reset-resend-btn:disabled {
          opacity: 0.5; cursor: not-allowed; text-decoration: none;
        }

        @media (max-width: 600px) {
          .reset-content { padding: 32px 24px; }
          .reset-header { padding: 28px 24px; }
          .reset-header-title { font-size: 22px; }
          .reset-actions { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="reset-root">
        <div className="reset-card">
          {/* Header */}
          <div className="reset-header">
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <Link href="/login" style={{ color: "rgba(255,255,255,0.7)", fontSize: 24, textDecoration: "none" }}>
                ← 
              </Link>
              <div style={{ flex: 1 }}>
                <div className="reset-header-title">Reset Password</div>
                <div className="reset-header-sub">
                  {step === "phone" && "Step 1 of 3: Enter your WhatsApp number"}
                  {step === "otp" && "Step 2 of 3: Enter security verification code"}
                  {step === "password" && "Step 3 of 3: Setup your new password"}
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="reset-content">
            {/* Step Indicators */}
            <div className="reset-step-indicator">
              <div className={`reset-step-dot ${step === "phone" ? "active" : "done"}`}>
                {step !== "phone" ? "✓" : "1"}
              </div>
              <div className={`reset-step-dot ${step === "otp" ? "active" : step === "password" ? "done" : ""}`}>
                {step === "password" ? "✓" : "2"}
              </div>
              <div className={`reset-step-dot ${step === "password" ? "active" : ""}`}>
                3
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="reset-error">
                <span style={{ fontSize: 18, flexShrink: 0 }}>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Success Message */}
            {successMsg && (
              <div className="reset-success">
                <span style={{ fontSize: 18, flexShrink: 0 }}>✓</span>
                <span>{successMsg}</span>
              </div>
            )}

            {/* STEP 1: Phone submission */}
            {step === "phone" && (
              <form onSubmit={handleSendOtp}>
                <div className="reset-field">
                  <label>WhatsApp Number</label>
                  <input
                    required
                    type="tel"
                    className="reset-input"
                    placeholder="e.g. +1234567890"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <small style={{ color: "#6B7280", marginTop: 6, display: "block" }}>
                    Provide the registered phone number linked to your account.
                  </small>
                </div>

                <button type="submit" className="reset-btn" disabled={loading || !phone.trim()}>
                  {loading ? "Processing..." : "Send Verification Code →"}
                </button>
              </form>
            )}

            {/* STEP 2: Verify OTP */}
            {step === "otp" && (
              <form onSubmit={handleVerifyOtp}>
                <div className="reset-field">
                  <label>Verification Code (OTP)</label>
                  <input
                    required
                    type="text"
                    className="reset-input otp-input"
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    maxLength={6}
                  />
                  <small style={{ color: "#6B7280", marginTop: 6, display: "block" }}>
                    Enter the 6-digit validation code sent directly via WhatsApp.
                  </small>
                </div>

                <div className="reset-actions">
                  <button
                    type="button"
                    className="reset-btn reset-btn-secondary"
                    onClick={handleBack}
                    disabled={loading}
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    className="reset-btn"
                    disabled={loading || otp.length !== 6}
                  >
                    {loading ? "Verifying..." : "Verify Code →"}
                  </button>
                </div>

                {countdown > 0 ? (
                  <p style={{ textAlign: "center", color: "#6B7280", marginTop: 16, fontLimits: 13 }}>
                    Resend code available in {countdown}s
                  </p>
                ) : (
                  <button
                    type="button"
                    className="reset-resend-btn"
                    onClick={handleResendOtp}
                    disabled={loading || countdown > 0}
                  >
                    Resend Code
                  </button>
                )}
              </form>
            )}

            {/* STEP 3: Change Password */}
            {step === "password" && (
              <form onSubmit={handleResetPassword}>
                <div className="reset-field">
                  <label>New Password</label>
                  <div className="reset-pass-wrap">
                    <input
                      required
                      type={showPass ? "text" : "password"}
                      className="reset-input"
                      placeholder="Minimum 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="reset-pass-toggle"
                      onClick={() => setShowPass(!showPass)}
                    >
                      {showPass ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <div className="reset-field">
                  <label>Confirm New Password</label>
                  <div className="reset-pass-wrap">
                    <input
                      required
                      type={showPassConfirm ? "text" : "password"}
                      className="reset-input"
                      placeholder="Repeat your password"
                      value={newPasswordConfirm}
                      onChange={(e) => setNewPasswordConfirm(e.target.value)}
                    />
                    <button
                      type="button"
                      className="reset-pass-toggle"
                      onClick={() => setShowPassConfirm(!showPassConfirm)}
                    >
                      {showPassConfirm ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <div className="reset-actions">
                  <button
                    type="button"
                    className="reset-btn reset-btn-secondary"
                    onClick={handleBack}
                    disabled={loading}
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    className="reset-btn"
                    disabled={loading || newPassword.length < 8}
                  >
                    {loading ? "Updating..." : "Update Password ✓"}
                  </button>
                </div>
              </form>
            )}

            {/* Footer */}
            <div className="reset-footer">
              Remembered your credentials? <Link href="/login">Log In</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}