"use client";

import AuthSplitStage from "@/components/auth/AuthSplitStage";

interface InscriptionClientProps {
  showGoogle?: boolean;
  showFacebook?: boolean;
}

export default function InscriptionClient({
  showGoogle = true,
  showFacebook = true,
}: InscriptionClientProps) {
  return (
    <AuthSplitStage
      initialMode="register"
      showGoogle={showGoogle}
      showFacebook={showFacebook}
    />
  );
}
