import AsyncStorage from "@react-native-async-storage/async-storage"

const USER_ID_KEY = "journi_user_id"
const USER_EMAIL_KEY = "journi_user_email"

export const storageManager = {
  async saveUserId(userId: string) {
    try {
      await AsyncStorage.setItem(USER_ID_KEY, userId)
    } catch (error) {
      console.error("[v0] Error saving user ID:", error)
    }
  },

  async getUserId(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(USER_ID_KEY)
    } catch (error) {
      console.error("[v0] Error getting user ID:", error)
      return null
    }
  },

  async saveUserEmail(email: string) {
    try {
      await AsyncStorage.setItem(USER_EMAIL_KEY, email)
    } catch (error) {
      console.error("[v0] Error saving user email:", error)
    }
  },

  async getUserEmail(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(USER_EMAIL_KEY)
    } catch (error) {
      console.error("[v0] Error getting user email:", error)
      return null
    }
  },

  async clearUser() {
    try {
      await AsyncStorage.removeItem(USER_ID_KEY)
      await AsyncStorage.removeItem(USER_EMAIL_KEY)
    } catch (error) {
      console.error("[v0] Error clearing user:", error)
    }
  },
}
