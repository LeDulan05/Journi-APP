"use client"

import * as React from "react"
import { Text, TextInput, TouchableOpacity, View, StyleSheet, ScrollView, ActivityIndicator, Image, KeyboardAvoidingView, Platform } from "react-native"
import { useSignUp } from "@clerk/clerk-expo"
import { Link, useRouter } from "expo-router"
import { Ionicons } from "@expo/vector-icons"
import { apiClient } from "../../utils/api"
import { storageManager } from "../../utils/storage"

export default function SignUpScreen() {
  const { isLoaded, signUp, setActive } = useSignUp()
  const router = useRouter()

  const [emailAddress, setEmailAddress] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [pendingVerification, setPendingVerification] = React.useState(false)
  const [code, setCode] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState({})

  const validatePassword = (pwd) => {
    const newErrors = {}
    if (pwd.length < 8) newErrors.length = "Password must be at least 8 characters"
    return newErrors
  }

  const handlePasswordChange = (pwd) => {
    setPassword(pwd)
    if (pwd.length > 0) {
      setErrors(validatePassword(pwd))
    } else {
      setErrors({})
    }
  }

  const onSignUpPress = async () => {
    if (!isLoaded) return

    if (password !== confirmPassword) {
      setErrors({ ...errors, match: "Passwords do not match" })
      return
    }

    const passwordErrors = validatePassword(password)
    if (Object.keys(passwordErrors).length > 0) {
      setErrors(passwordErrors)
      return
    }

    setLoading(true)

    try {
      await signUp.create({
        emailAddress,
        password,
      })

      await signUp.prepareEmailAddressVerification({ strategy: "email_code" })
      setPendingVerification(true)
    } catch (err) {
      console.error(JSON.stringify(err, null, 2))
      setErrors({ ...errors, submit: err.errors?.[0]?.message || "Sign up failed" })
    } finally {
      setLoading(false)
    }
  }

  const onVerifyPress = async () => {
    if (!isLoaded) return
    setLoading(true)

    try {
      const signUpAttempt = await signUp.attemptEmailAddressVerification({
        code,
      })

      if (signUpAttempt.status === "complete") {
        const clerkId = signUpAttempt.createdUserId
        
        await storageManager.saveUserId(clerkId)
        await storageManager.saveUserEmail(emailAddress)

        try {
          const response = await apiClient.createUser({
            clerkId,
            email: emailAddress,
            firstName: "", 
            lastName: "",
          })
          console.log("[v0] User created in backend successfully")

          if (response && response.user && response.user.id) {
             const backendId = response.user.id.toString()
             await storageManager.saveUserId(backendId)
             console.log("[v0] Correct Backend ID saved:", backendId)
          }

        } catch (backendError) {
          console.error("[v0] Failed to create user in backend:", backendError)
        }

        await setActive({ session: signUpAttempt.createdSessionId })
        router.replace("/") 
      } else {
        console.error(JSON.stringify(signUpAttempt, null, 2))
      }
    } catch (err) {
      setErrors({ ...errors, verify: "Invalid verification code" })
    } finally {
      setLoading(false)
    }
  }

  if (pendingVerification) {
    return (
      // FIX 1: Wrap Verification screen too
      <View style={[styles.mainWrapper, { justifyContent: 'center', alignItems: 'center' }]}>
        <View style={styles.container}>
            <View style={styles.logoContainer}>
            <Image source={require("../../assets/iconNameTag.png")} style={styles.logoImage} resizeMode="contain" />
            </View>
            <Text style={styles.title}>Verify Your Email</Text>
            <Text style={styles.subtitle}>Enter the code we sent to your email</Text>

            <View style={styles.inputContainer}>
            <TextInput
                style={styles.input}
                value={code}
                placeholder="Enter verification code"
                placeholderTextColor="#999"
                onChangeText={(code) => setCode(code)}
                keyboardType="number-pad"
            />
            </View>

            {errors.verify && <Text style={styles.errorText}>{errors.verify}</Text>}

            <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={onVerifyPress}
            disabled={loading}
            >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Verify Email</Text>}
            </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    // FIX 2: Outer View acts as the permanent colored canvas
    <View style={styles.mainWrapper}>
        <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
            <View style={styles.container}>
            
            <View style={styles.logoContainer}>
                {/* Reduced Logo Size */}
                <Image source={require("../../assets/iconNameTag.png")} style={styles.logoImage} resizeMode="contain" />
            </View>

            <View style={styles.inputContainer}>
                <Ionicons name="mail" size={20} color="#415E66" style={styles.inputIcon} />
                <TextInput
                style={styles.input}
                autoCapitalize="none"
                value={emailAddress}
                placeholder="Email Address"
                placeholderTextColor="#999"
                onChangeText={(email) => setEmailAddress(email)}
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
                onChangeText={handlePasswordChange}
                />
            </View>

            {password.length > 0 && (
                <View style={styles.requirementsContainer}>
                <RequirementItem text="At least 8 characters" met={password.length >= 8} />
                </View>
            )}

            <View style={styles.inputContainer}>
                <Ionicons name="lock-closed" size={20} color="#415E66" style={styles.inputIcon} />
                <TextInput
                style={styles.input}
                value={confirmPassword}
                placeholder="Confirm Password"
                placeholderTextColor="#999"
                secureTextEntry={true}
                onChangeText={setConfirmPassword}
                />
            </View>

            {errors.match && <Text style={styles.errorText}>{errors.match}</Text>}
            {errors.submit && <Text style={styles.errorText}>{errors.submit}</Text>}

            <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={onSignUpPress}
                disabled={loading}
            >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account</Text>}
            </TouchableOpacity>

            <View style={styles.footerContainer}>
                <Text style={styles.footerText}>Already have an account?</Text>
                <Link href="/sign-in">
                <Text style={styles.linkText}>Sign in</Text>
                </Link>
            </View>

            <TouchableOpacity onPress={() => router.push("/forgot-password")}>
                <Text style={styles.forgotPasswordLink}>Forgot password?</Text>
            </TouchableOpacity>
            </View>
        </ScrollView>
        </KeyboardAvoidingView>
    </View>
  )
}

function RequirementItem({ text, met }) {
  return (
    <View style={styles.requirementItem}>
      <Text style={[styles.requirementIcon, met && styles.metIcon]}>{met ? "✓" : "○"}</Text>
      <Text style={[styles.requirementText, met && styles.metText]}>{text}</Text>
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
    paddingHorizontal: 20,
    paddingTop: 60, 
    paddingBottom: 20,
    justifyContent: "flex-start", 
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 10, 
  },
  logoImage: {
    width: 200, 
    height: 200,  
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF", 
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#B0D4DE", 
    textAlign: "center",
    marginBottom: 30,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 25,
    marginBottom: 15,
    paddingHorizontal: 15,
    height: 50,
    elevation: 2, 
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  inputIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  requirementsContainer: {
    backgroundColor: "rgba(255,255,255,0.1)", 
    borderRadius: 10,
    padding: 12,
    marginBottom: 15,
  },
  requirementItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  requirementIcon: {
    width: 20,
    fontSize: 14,
    color: "#B0D4DE",
    marginRight: 10,
    fontWeight: "bold",
  },
  metIcon: {
    color: "#3FA73F", 
  },
  requirementText: {
    fontSize: 12,
    color: "#E0E0E0",
  },
  metText: {
    color: "#3FA73F",
  },
  errorText: {
    color: "#FF6B35", 
    fontSize: 12,
    marginBottom: 10,
    marginLeft: 5,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#0066CC", 
    borderRadius: 25,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  footerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  footerText: {
    color: "#B0D4DE",
    fontSize: 14,
    marginRight: 5,
  },
  linkText: {
    color: "#FF9500", 
    fontSize: 14,
    fontWeight: "bold",
  },
  forgotPasswordLink: {
    color: "#FF9500",
    fontSize: 14,
    textAlign: "center",
    marginTop: 15,
    textDecorationLine: "underline",
  },
})