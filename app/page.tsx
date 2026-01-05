"use client"

import { useAuth, useUser } from "@clerk/clerk-expo"
import { useRouter } from "expo-router"
import { Text, TouchableOpacity, View, StyleSheet } from "react-native"
import React from "react"

export default function Page() {
  const { signOut } = useAuth()
  const { user } = useUser()
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)

  const onSignOutPress = async () => {
    setIsLoading(true)
    try {
      await signOut()
      router.replace("/(auth)/sign-in")
    } catch (err) {
      console.error(JSON.stringify(err, null, 2))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Account</Text>
          <Text style={styles.description}>Manage your account settings</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.userInfo}>
            <Text style={styles.userLabel}>Signed in as</Text>
            <Text style={styles.userName}>{user?.emailAddresses[0]?.emailAddress}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.button, styles.signOutButton, isLoading && styles.buttonDisabled]}
            onPress={onSignOutPress}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>{isLoading ? "Signing out..." : "Sign Out"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: "#6b7280",
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  userInfo: {
    gap: 8,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#e5e7eb",
  },
  userLabel: {
    fontSize: 12,
    color: "#9ca3af",
    fontWeight: "500",
  },
  userName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  footer: {
    padding: 24,
    gap: 16,
  },
  button: {
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  signOutButton: {
    backgroundColor: "#dc2626",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
})
