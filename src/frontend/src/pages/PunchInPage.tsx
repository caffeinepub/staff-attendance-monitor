import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  IdCard,
  Loader2,
  LogIn,
  LogOut,
  RotateCcw,
  User,
  UserCircle2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalBlob } from "../backend";
import { useCamera } from "../camera/useCamera";
import { useEmployeeProfile } from "../hooks/useEmployeeProfile";
import { usePunchMutation, usePunchStatus } from "../hooks/useQueries";

// ─── Login Screen ──────────────────────────────────────────────────────────────
function LoginScreen({
  onLogin,
  isLoggingIn,
}: { onLogin: () => void; isLoggingIn: boolean }) {
  return (
    <motion.div
      key="login"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center min-h-[60vh] py-12"
    >
      <div className="glass-card rounded-2xl p-10 max-w-sm w-full flex flex-col items-center gap-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15">
          <UserCircle2 className="h-8 w-8 text-primary" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground mb-2">
            Employee Sign In
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Sign in with your Internet Identity to punch in or out and record
            your attendance.
          </p>
        </div>

        {isLoggingIn ? (
          <div
            data-ocid="employee.loading_state"
            className="flex items-center gap-2 text-sm text-muted-foreground py-2"
          >
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Signing in...</span>
          </div>
        ) : (
          <Button
            data-ocid="employee.login_button"
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
            onClick={onLogin}
          >
            <LogIn className="mr-2 h-4 w-4" />
            Sign In with Internet Identity
          </Button>
        )}
      </div>
    </motion.div>
  );
}

// ─── Profile Setup ─────────────────────────────────────────────────────────────
function ProfileSetupScreen({
  onSave,
  isSaving,
  saveError,
}: {
  onSave: (name: string, employeeId: string) => void;
  isSaving: boolean;
  saveError: Error | null;
}) {
  const [name, setName] = useState("");
  const [employeeId, setEmployeeId] = useState("");

  const handleSubmit = () => {
    if (!name.trim()) {
      toast.error("Please enter your full name.");
      return;
    }
    if (!employeeId.trim()) {
      toast.error("Please enter your Employee ID.");
      return;
    }
    onSave(name.trim(), employeeId.trim());
  };

  return (
    <motion.div
      key="profile-setup"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center min-h-[60vh] py-12"
    >
      <div className="glass-card rounded-2xl p-10 max-w-sm w-full flex flex-col gap-5">
        <div className="text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 mx-auto mb-3">
            <IdCard className="h-7 w-7 text-primary" />
          </div>
          <h2 className="font-display text-2xl font-bold text-foreground mb-1">
            Set Up Your Profile
          </h2>
          <p className="text-sm text-muted-foreground">
            Enter your details to get started.
          </p>
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="profileName"
            className="text-sm font-medium flex items-center gap-1.5"
          >
            <User className="h-3.5 w-3.5 text-muted-foreground" />
            Full Name
          </Label>
          <Input
            id="profileName"
            data-ocid="profile.name_input"
            placeholder="e.g. Sarah Johnson"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSaving}
            className="bg-input border-border"
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="profileEmployeeId"
            className="text-sm font-medium flex items-center gap-1.5"
          >
            <IdCard className="h-3.5 w-3.5 text-muted-foreground" />
            Employee ID
          </Label>
          <Input
            id="profileEmployeeId"
            data-ocid="profile.employee_id_input"
            placeholder="e.g. EMP-00142"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            disabled={isSaving}
            className="bg-input border-border"
          />
        </div>

        {saveError && (
          <div
            data-ocid="profile.error_state"
            className="flex items-start gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>
              {saveError.message || "Failed to save profile. Please try again."}
            </span>
          </div>
        )}

        <Button
          data-ocid="profile.save_button"
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
          onClick={handleSubmit}
          disabled={isSaving}
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Profile"
          )}
        </Button>
      </div>
    </motion.div>
  );
}

// ─── Main Punch-In UI ──────────────────────────────────────────────────────────
function PunchForm({
  profileName,
  profileEmployeeId,
  onLogout,
}: {
  profileName: string;
  profileEmployeeId: string;
  onLogout: () => void;
}) {
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [successData, setSuccessData] = useState<{
    punchType: string;
    name: string;
  } | null>(null);

  const {
    videoRef,
    canvasRef,
    isActive,
    isLoading: cameraLoading,
    error: cameraError,
    isSupported,
    startCamera,
    stopCamera,
    capturePhoto,
  } = useCamera({ facingMode: "user", quality: 0.85, format: "image/jpeg" });

  const { data: isPunchedIn, isLoading: statusLoading } =
    usePunchStatus(profileEmployeeId);
  const punchMutation = usePunchMutation();

  const didStartRef = useRef(false);
  useEffect(() => {
    if (!didStartRef.current) {
      didStartRef.current = true;
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const handleCapture = useCallback(async () => {
    const file = await capturePhoto();
    if (file) {
      setCapturedFile(file);
      const preview = URL.createObjectURL(file);
      setCapturedPreview(preview);
      await stopCamera();
    } else {
      toast.error("Failed to capture photo. Please try again.");
    }
  }, [capturePhoto, stopCamera]);

  const handleRetake = useCallback(async () => {
    if (capturedPreview) URL.revokeObjectURL(capturedPreview);
    setCapturedFile(null);
    setCapturedPreview(null);
    await startCamera();
  }, [capturedPreview, startCamera]);

  const handleSubmit = useCallback(async () => {
    if (!capturedFile) {
      toast.error("Please capture your selfie first.");
      return;
    }
    const punchType = isPunchedIn ? "out" : "in";
    try {
      setIsUploading(true);
      setUploadProgress(0);
      const bytes = new Uint8Array(await capturedFile.arrayBuffer());
      const blob = ExternalBlob.fromBytes(bytes).withUploadProgress((pct) => {
        setUploadProgress(pct);
      });
      const photoIdBytes = await blob.getBytes();
      const photoId = btoa(
        String.fromCharCode(...new Uint8Array(photoIdBytes).slice(0, 32)),
      );
      await punchMutation.mutateAsync({
        staffName: profileName,
        employeeId: profileEmployeeId,
        photoId,
        punchType,
      });
      setSuccessData({ punchType, name: profileName });
      if (capturedPreview) URL.revokeObjectURL(capturedPreview);
      setCapturedFile(null);
      setCapturedPreview(null);
    } catch (err: any) {
      toast.error(
        err?.message || "Failed to record attendance. Please try again.",
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  }, [
    capturedFile,
    capturedPreview,
    isPunchedIn,
    punchMutation,
    profileName,
    profileEmployeeId,
  ]);

  const handleDismissSuccess = useCallback(() => {
    setSuccessData(null);
    startCamera();
  }, [startCamera]);

  const punchType = isPunchedIn ? "out" : "in";
  const isPunchIn = punchType === "in";
  const isSubmitting = isUploading || punchMutation.isPending;

  return (
    <AnimatePresence mode="wait">
      {successData ? (
        <motion.div
          key="success"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="flex flex-col items-center justify-center py-20"
          data-ocid="punch.success_state"
        >
          <div
            className={`mb-6 flex h-20 w-20 items-center justify-center rounded-full ${
              successData.punchType === "in"
                ? "bg-punch-in/20 text-punch-in"
                : "bg-punch-out/20 text-punch-out"
            }`}
          >
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h2 className="font-display text-2xl font-bold text-foreground mb-2">
            {successData.punchType === "in" ? "Punched In" : "Punched Out"}{" "}
            Successfully!
          </h2>
          <p className="text-muted-foreground mb-2">
            Welcome,{" "}
            <span className="text-foreground font-medium">
              {successData.name}
            </span>
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            {new Date().toLocaleString()}
          </p>
          <Button
            onClick={handleDismissSuccess}
            variant="outline"
            className="border-border hover:bg-accent"
          >
            Record Another
          </Button>
        </motion.div>
      ) : (
        <motion.div
          key="form"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Camera Column */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Camera Preview
                </h2>
                {isActive && (
                  <span className="flex items-center gap-1.5 text-xs text-punch-in">
                    <span className="h-2 w-2 rounded-full bg-punch-in animate-pulse" />
                    Live
                  </span>
                )}
              </div>

              <div
                data-ocid="punch.camera_canvas_target"
                className="relative w-full overflow-hidden rounded-lg border border-border bg-card"
                style={{ aspectRatio: "4/3" }}
              >
                {capturedPreview ? (
                  <img
                    src={capturedPreview}
                    alt="Captured selfie"
                    className="h-full w-full object-cover"
                    style={{ transform: "scaleX(-1)" }}
                  />
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      className="h-full w-full object-cover"
                      style={{ transform: isActive ? "scaleX(-1)" : undefined }}
                      playsInline
                      muted
                      autoPlay
                    />
                    {isActive && (
                      <div className="absolute inset-0 camera-scan pointer-events-none" />
                    )}
                    {isActive && (
                      <div className="absolute inset-4 pointer-events-none">
                        <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-primary opacity-60" />
                        <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-primary opacity-60" />
                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-primary opacity-60" />
                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-primary opacity-60" />
                      </div>
                    )}
                    {!isActive && !cameraLoading && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card">
                        <CameraOff className="h-10 w-10 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground text-center px-4">
                          {cameraError
                            ? cameraError.message
                            : "Camera not started"}
                        </p>
                        {isSupported !== false && (
                          <Button
                            size="sm"
                            onClick={startCamera}
                            variant="outline"
                          >
                            Start Camera
                          </Button>
                        )}
                      </div>
                    )}
                    {cameraLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-card">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    )}
                  </>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>

              {cameraError && !capturedPreview && (
                <div
                  data-ocid="punch.error_state"
                  className="flex items-start gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{cameraError.message}</span>
                </div>
              )}

              {!capturedPreview ? (
                <Button
                  data-ocid="punch.capture_button"
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={handleCapture}
                  disabled={!isActive || cameraLoading}
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Capture Selfie
                </Button>
              ) : (
                <Button
                  data-ocid="punch.retake_button"
                  variant="outline"
                  className="w-full border-border hover:bg-accent"
                  onClick={handleRetake}
                  disabled={isSubmitting}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Retake Photo
                </Button>
              )}
            </div>

            {/* Form Column */}
            <div className="space-y-5">
              {/* Profile Card */}
              <div className="glass-card rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 shrink-0">
                    <UserCircle2 className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {profileName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {profileEmployeeId}
                    </p>
                  </div>
                </div>
                <Button
                  data-ocid="employee.logout_button"
                  variant="ghost"
                  size="sm"
                  onClick={onLogout}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  <LogOut className="h-3.5 w-3.5 mr-1" />
                  Sign Out
                </Button>
              </div>

              <h2 className="font-display text-lg font-semibold text-foreground">
                Your Attendance
              </h2>

              {/* Punch Status Badge */}
              {!statusLoading && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    Current status:
                  </span>
                  {isPunchedIn ? (
                    <Badge className="bg-punch-out/20 text-punch-out border-punch-out/40">
                      Punched In — click to Punch Out
                    </Badge>
                  ) : (
                    <Badge className="bg-punch-in/20 text-punch-in border-punch-in/40">
                      Not Punched In — click to Punch In
                    </Badge>
                  )}
                </div>
              )}

              {isUploading && uploadProgress > 0 && (
                <div data-ocid="punch.loading_state" className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Uploading photo...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {punchMutation.isError && (
                <div
                  data-ocid="punch.error_state"
                  className="flex items-start gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>
                    {punchMutation.error?.message || "Something went wrong"}
                  </span>
                </div>
              )}

              <Button
                data-ocid="punch.submit_button"
                className={`w-full font-semibold mt-2 ${
                  isPunchIn
                    ? "bg-punch-in hover:bg-punch-in/90 text-punch-in-foreground shadow-glow-green"
                    : "bg-punch-out hover:bg-punch-out/90 text-punch-out-foreground shadow-glow-red"
                }`}
                onClick={handleSubmit}
                disabled={isSubmitting || !capturedFile}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : isPunchIn ? (
                  <>
                    <LogIn className="mr-2 h-4 w-4" />
                    Punch In
                  </>
                ) : (
                  <>
                    <LogOut className="mr-2 h-4 w-4" />
                    Punch Out
                  </>
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                {!capturedFile
                  ? "Capture your selfie to proceed"
                  : `Ready to punch ${punchType}`}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Page Orchestrator ─────────────────────────────────────────────────────────
export function PunchInPage() {
  const {
    isLoggedIn,
    isInitializing,
    isLoggingIn,
    isLoadingProfile,
    profile,
    login,
    logout,
    saveProfile,
    isSavingProfile,
    saveProfileError,
  } = useEmployeeProfile();

  if (isInitializing || (isLoggedIn && isLoadingProfile)) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-background">
      {/* Hero Banner */}
      <div
        className="relative h-32 overflow-hidden"
        style={{
          backgroundImage:
            "url('/assets/generated/attendance-hero-bg.dim_1200x400.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-background/60" />
        <div className="relative container mx-auto px-4 md:px-6 h-full flex flex-col justify-center">
          <p className="text-xs font-medium uppercase tracking-widest text-primary mb-1">
            Attendance Terminal
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
            Record Your Attendance
          </h1>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-8 max-w-4xl">
        <AnimatePresence mode="wait">
          {!isLoggedIn ? (
            <LoginScreen
              key="login"
              onLogin={login}
              isLoggingIn={isLoggingIn}
            />
          ) : !profile ? (
            <ProfileSetupScreen
              key="profile-setup"
              onSave={saveProfile}
              isSaving={isSavingProfile}
              saveError={saveProfileError as Error | null}
            />
          ) : (
            <motion.div
              key="punch-form"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25 }}
            >
              <PunchForm
                profileName={profile.name}
                profileEmployeeId={profile.employeeId}
                onLogout={logout}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
