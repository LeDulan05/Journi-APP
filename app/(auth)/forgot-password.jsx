"use client"

import * as React from "react"
import { Text, TextInput, TouchableOpacity, View, StyleSheet, ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView } from "react-native"
import { useSignIn } from "@clerk/clerk-expo" // Updated to useSignIn hook
import { useRouter } from "expo-router"
import { Ionicons } from "@expo/vector-icons"

export default function ForgotPasswordScreen() {
  const { signIn, setActive, isLoaded } = useSignIn()
  const router = useRouter()

  const [emailAddress, setEmailAddress] = React.useState("")
  const [code, setCode] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [errors, setErrors] = React.useState({})
  const [stage, setStage] = React.useState("email") // 'email', 'code', 'password'

  const handleSendCode = async () => {
    if (!isLoaded) return;
    if (!emailAddress.trim()) {
      setErrors({ email: "Please enter your email" })
      return
    }

    setLoading(true)
    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: emailAddress,
      })
      setStage("code")
      setErrors({})
    } catch (err) {
      setErrors({ email: err.errors?.[0]?.message || "Failed to send code. Try again." })
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyCode = () => {
    if (!code.trim()) {
      setErrors({ code: "Please enter the verification code" })
      return
    }
    setStage("password")
    setErrors({})
  }

  const handleResetPassword = async () => {
    if (!isLoaded) return;
    if (newPassword !== confirmPassword) {
      setErrors({ password: "Passwords do not match" })
      return
    }

    if (newPassword.length < 8) {
      setErrors({ password: "Password must be at least 8 characters" })
      return
    }

    setLoading(true)
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code,
        password: newPassword,
      })

      if (result.status === "complete") {
        // Log the user in immediately after reset
        await setActive({ session: result.createdSessionId })
        router.replace("/") // Go to Dashboard
      } else {
        console.log(result)
      }
    } catch (err) {
      setErrors({ password: err.errors?.[0]?.message || "Failed to reset password." })
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    // FIX 1: Main Wrapper for background color
    <View style={styles.mainWrapper}>
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
        >
            <ScrollView 
                contentContainerStyle={styles.scrollContainer} 
                keyboardShouldPersistTaps="handled"
                style={{ backgroundColor: "#415E65" }}
            >
                <View style={styles.container}>
                    {/* Logo */}
                    <View style={styles.logoContainer}>
                        <Image 
                            source={require("../../assets/iconNameTag.png")} 
                            style={styles.logoImage} 
                            resizeMode="contain" 
                        />
                    </View>

                    <Text style={styles.title}>Reset Password</Text>
                    
                    {/* Stage 1: Email */}
                    {stage === "email" && (
                        <>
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
                        {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
                        <TouchableOpacity
                            style={[styles.button, loading && styles.buttonDisabled]}
                            onPress={handleSendCode}
                            disabled={loading}
                        >
                            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send Reset Code</Text>}
                        </TouchableOpacity>
                        </>
                    )}

                    {/* Stage 2: Verify Code */}
                    {stage === "code" && (
                        <>
                        <Text style={styles.infoText}>Enter the code we sent to {emailAddress}</Text>
                        <View style={styles.inputContainer}>
                            <Ionicons name="key" size={20} color="#415E66" style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={code}
                                placeholder="Verification Code"
                                placeholderTextColor="#999"
                                onChangeText={setCode}
                                keyboardType="number-pad"
                            />
                        </View>
                        {errors.code && <Text style={styles.errorText}>{errors.code}</Text>}
                        <TouchableOpacity style={styles.button} onPress={handleVerifyCode}>
                            <Text style={styles.buttonText}>Verify Code</Text>
                        </TouchableOpacity>
                        </>
                    )}

                    {/* Stage 3: New Password */}
                    {stage === "password" && (
                        <>
                        <View style={styles.inputContainer}>
                            <Ionicons name="lock-closed" size={20} color="#415E66" style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={newPassword}
                                placeholder="New Password"
                                placeholderTextColor="#999"
                                secureTextEntry={true}
                                onChangeText={setNewPassword}
                            />
                        </View>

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
                        {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
                        <TouchableOpacity
                            style={[styles.button, loading && styles.buttonDisabled]}
                            onPress={handleResetPassword}
                            disabled={loading}
                        >
                            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Reset Password</Text>}
                        </TouchableOpacity>
                        </>
                    )}

                    {/* Back to Sign In */}
                    <TouchableOpacity onPress={() => router.replace("/sign-in")}>
                        <Text style={styles.backLink}>Back to Sign In</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: "#415E65",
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
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  logoImage: {
    width: 200, 
    height: 200,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#b0d4de",
    textAlign: "center",
    marginBottom: 30,
  },
  infoText: {
    fontSize: 14,
    color: "#b0d4de",
    textAlign: "center",
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 25,
    marginBottom: 15,
    paddingHorizontal: 15,
    height: 50,
    width: '100%',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  errorText: {
    color: "#FF6B35",
    fontSize: 12,
    marginBottom: 10,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#0066cc",
    borderRadius: 25,
    height: 50,
    width: '100%',
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  backLink: {
    color: "#ff9500",
    fontSize: 14,
    textAlign: "center",
    textDecorationLine: "underline",
    marginTop: 10,
  },
})