import { Redirect } from "expo-router";
import { useAuth } from "@clerk/clerk-expo";

export default function Index() {
  const { isSignedIn } = useAuth();

  if (isSignedIn) {
    // If logged in, go to Home
    return <Redirect href="/home" />;
  }

  // If NOT logged in, go to Sign In
  return <Redirect href="/(auth)/sign-in" />;
}