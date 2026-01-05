"use client"

import { useSignIn, useClerk } from "@clerk/clerk-expo" 
import { Link, useRouter } from "expo-router"
import { Text, TextInput, TouchableOpacity, View, StyleSheet, ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView } from "react-native"
import React from "react"
import { Ionicons } from "@expo/vector-icons"
import { storageManager } from "../../utils/storage"
import { apiClient } from "../../utils/api" 

export default function Page() {
  const { signIn, setActive, isLoaded } = useSignIn()
  const { client } = useClerk() 
  const router = useRouter()

  const [emailAddress, setEmailAddress] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState("")

  const onSignInPress = async () => {
    if (!isLoaded) return
    setIsLoading(true)
    setError("")

    try {
      const signInAttempt = await signIn.create({ identifier: emailAddress, password })
      if (signInAttempt.status === "complete") {
        const activeSession = client.sessions.find(s => s.id === signInAttempt.createdSessionId)
        const clerkId = activeSession ? activeSession.user.id : signInAttempt.userId
        
        if (clerkId) {
            await storageManager.saveUserId(clerkId)
            await storageManager.saveUserEmail(emailAddress)
            try {
                let userBackendData = await apiClient.getUserByClerkId(clerkId)
                if (!userBackendData || userBackendData.error) {
                    userBackendData = await apiClient.createUser({ clerkId, email: emailAddress, firstName: "", lastName: "" })
                }
                if (userBackendData) {
                    const realId = (userBackendData.user?.id || userBackendData.id || "").toString()
                    if (realId) await storageManager.saveUserId(realId)
                }
            } catch (backendError) { console.error(backendError) }
        }
        await setActive({ session: signInAttempt.createdSessionId })
      } else {
        setError("Sign in failed.")
      }
    } catch (err) {
      setError("Invalid email or password")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    // FIX 1: Outer View acts as the permanent colored canvas
    <View style={styles.mainWrapper}>
        <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        >
        <ScrollView 
            contentContainerStyle={styles.scrollContainer} 
            keyboardShouldPersistTaps="handled"
            // FIX 2: Ensure ScrollView matches background
            style={{ backgroundColor: "#415E65" }}
        >
            <View style={styles.container}>
            <View style={styles.logoContainer}>
                <Image 
                source={require("../../assets/iconNameTag.png")} 
                style={styles.logoImage} 
                resizeMode="contain" 
                />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.inputContainer}>
                <Ionicons name="mail" size={20} color="#415E66" style={styles.inputIcon} />
                <TextInput
                style={styles.input}
                autoCapitalize="none"
                value={emailAddress}
                placeholder="Email Address"
                placeholderTextColor="#999"
                onChangeText={setEmailAddress}
                />
            </View>

            <View style={styles.inputContainer}>
                <Ionicons name="lock-closed" size={20} color="#415E66" style={styles.inputIcon} />
                <TextInput
                style={styles.input}
                value={password}
                placeholder="Password"
                placeholderTextColor="#999"
                secureTextEntry={true}
                onChangeText={setPassword}
                />
            </View>

            <TouchableOpacity style={styles.signInButton} onPress={onSignInPress} disabled={isLoading}>
                {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.signInButtonText}>Sign in</Text>}
            </TouchableOpacity>

            <View style={styles.signUpContainer}>
                <Text style={styles.signUpText}>Don't have an account? </Text>
                <Link href="/sign-up">
                <Text style={styles.signUpLink}>Sign up</Text>
                </Link>
            </View>
            </View>
        </ScrollView>
        </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  // New Main Wrapper style
  mainWrapper: {
    flex: 1,
    backgroundColor: "#415E65", // Ensures the background is ALWAYS this color
  },
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: "#415E65",
  },
  container: {
    flex: 1,
    backgroundColor: "#415E65",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 80,
    paddingBottom: 20,
  },
  logoContainer: {
    marginBottom: 30,
    alignItems: "center",
  },
  logoImage: {
    width: 200, // Kept as requested
    height: 200,
  },
  errorText: {
    color: "#FF6B35",
    marginBottom: 16,
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 25,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 48,
    width: "100%",
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#000",
  },
  signInButton: {
    backgroundColor: "#0066CC",
    borderRadius: 25,
    paddingVertical: 14,
    width: "100%",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 24,
  },
  signInButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  signUpContainer: {
    flexDirection: "row",
    marginTop: 10,
  },
  signUpText: {
    color: "#ccc",
    fontSize: 14,
  },
  signUpLink: {
    color: "#FF9500",
    fontSize: 14,
    fontWeight: "600",
  },
})