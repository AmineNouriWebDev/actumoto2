"use client";

import AuthSplitStage from "@/components/auth/AuthSplitStage";

interface ConnexionClientProps {
  showGoogle?: boolean;
  showFacebook?: boolean;
}

export default function ConnexionClient({
  showGoogle = true,
  showFacebook = true,
}: ConnexionClientProps) {
  return (
    <AuthSplitStage
      initialMode="login"
      showGoogle={showGoogle}
      showFacebook={showFacebook}
    />
  );
}
