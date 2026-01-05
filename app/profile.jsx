"use client"

import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Image, TextInput, Alert } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { useState, useEffect } from "react"
import { useClerk } from "@clerk/clerk-expo"
import { useNavigation } from "@react-navigation/native"
import * as Linking from "expo-linking"
import { LinearGradient } from "expo-linear-gradient"

import { SafeScreen } from "../components/safe-screen"
import { apiClient } from "../utils/api"
import { storageManager } from "../utils/storage"

export default function Profile() {
  const { signOut } = useClerk()
  const navigation = useNavigation()
  
  // --- STATE ---
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  // Data State
  const [userId, setUserId] = useState(null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  // We don't need 'avatar' state anymore since we are using Hello Kitty
  // const [avatar, setAvatar] = useState("https://i.pravatar.cc/150?img=11")

  // --- MOCK DATA ---
  const streaks = {
    days: 12,
    nextGoal: 15
  }

  const achievements = [
    { id: 1, name: "Early Bird", icon: "sunny", color: "#FFB300" },
    { id: 2, name: "Eco Warrior", icon: "leaf", color: "#3FA73F" },
    { id: 3, name: "Marathoner", icon: "footsteps", color: "#415E66" },
    { id: 4, name: "Saver", icon: "wallet", color: "#82BCCC" },
  ]

  // --- 1. LOAD DATA ---
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true)
        const storedId = await storageManager.getUserId()
        console.log("[Profile] Stored ID:", storedId)

        if (!storedId) {
             setLoading(false)
             return
        }
        setUserId(storedId)

        const user = await apiClient.getUserByClerkId(storedId)
        
        if (user) {
          setName(user.name || user.firstName || "")
          setEmail(user.email || "")
        } 
      } catch (error) {
        console.error("[Profile] Error:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  // --- 2. UPDATE BACKEND ---
  const handleSave = async () => {
    if (!name.trim()) {
        Alert.alert("Error", "Name cannot be empty")
        return
    }
    
    if (!userId) {
        Alert.alert("Error", "You are not logged in properly.");
        return;
    }

    try {
      setSaving(true)
      await apiClient.updateProfile(userId, { name })
      setIsEditing(false)
      Alert.alert("Success", "Profile updated successfully!")
    } catch (error) {
      console.error("[Profile] Save Error:", error)
      Alert.alert("Update Failed", "Could not save changes to server.")
    } finally {
      setSaving(false)
    }
  }

  // --- 3. LOGOUT ---
  const handleLogout = async () => {
    Alert.alert("Log Out", "Are you sure?", [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Log Out", 
          style: "destructive",
          onPress: async () => {
            try {
                await storageManager.clearUser() 
                await signOut()
                Linking.openURL(Linking.createURL('/'))
            } catch (err) {
                console.error("Logout error:", err)
            }
          }
        }
      ])
  }

  return (
    <SafeScreen>
      <View style={styles.container}>
        
        {/* HEADER */}
        <View style={styles.topBar}>
          <LinearGradient
            colors={["#415E66", "#82BCCC", "#D8E3DF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topGradient}
          />
          
          <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.openDrawer()}>
            <Image source={require("../assets/images/hellokitty.jpg")} style={styles.headerAvatar} />
            <Ionicons name="menu" size={22} color="#000" />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Profile</Text>
          
          <TouchableOpacity 
            style={styles.actionBtn} 
            onPress={() => isEditing ? handleSave() : setIsEditing(true)}
            disabled={saving || loading}
          >
             {saving ? (
                <ActivityIndicator size="small" color="#415E66" />
             ) : (
                <Ionicons name={isEditing ? "checkmark" : "pencil"} size={20} color="#415E66" />
             )}
          </TouchableOpacity>
        </View>

        {loading ? (
             <View style={styles.center}>
                <ActivityIndicator size="large" color="#415E66" />
            </View>
        ) : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            
            {/* 1. USER INFO */}
            <View style={styles.profileSection}>
                <View style={styles.avatarContainer}>
                    {/* 👇 CHANGED: Now uses the local Hello Kitty asset 👇 */}
                    <Image source={require("../assets/images/hellokitty.jpg")} style={styles.profilePic} />
                    
                    <View style={styles.editBadge}>
                         <Ionicons name="camera" size={12} color="#FFF" />
                    </View>
                </View>

                <View style={styles.infoContainer}>
                    {isEditing ? (
                        <TextInput 
                            value={name}
                            onChangeText={setName}
                            style={styles.nameInput}
                            autoFocus
                            placeholder="Enter Name"
                        />
                    ) : (
                        <Text style={styles.userName}>{name || "User"}</Text>
                    )}
                    <Text style={styles.userEmail}>{email}</Text>
                </View>
            </View>

            {/* 2. STREAK CARD */}
            <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Your Impact</Text>
                <View style={styles.streakCard}>
                    <LinearGradient
                        colors={["#FF9966", "#FF5E62"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.streakGradient}
                    >
                        <View style={styles.streakContent}>
                            <View style={styles.streakLeft}>
                                <Ionicons name="flame" size={32} color="#FFF" />
                                <View>
                                    <Text style={styles.streakCount}>{streaks.days} Day Streak</Text>
                                    <Text style={styles.streakSub}>Keep the momentum going!</Text>
                                </View>
                            </View>
                            <View style={styles.streakRight}>
                                <Text style={styles.streakNext}>Goal: {streaks.nextGoal}</Text>
                            </View>
                        </View>
                    </LinearGradient>
                </View>
            </View>

            {/* 3. ACHIEVEMENTS */}
            <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Achievements</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.badgesScroll}>
                    {achievements.map((badge) => (
                        <View key={badge.id} style={styles.badgeContainer}>
                            <View style={[styles.badgeCircle, { backgroundColor: badge.color + '20' }]}>
                                <Ionicons name={badge.icon} size={24} color={badge.color} />
                            </View>
                            <Text style={styles.badgeName}>{badge.name}</Text>
                        </View>
                    ))}
                </ScrollView>
            </View>

            {/* 4. SETTINGS */}
            <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Settings</Text>
                <View style={styles.settingsCard}>
                    <TouchableOpacity style={styles.settingRow}>
                        <View style={styles.settingLeft}>
                            <View style={[styles.iconBox, { backgroundColor: '#E0F2F1' }]}>
                                <Ionicons name="notifications-outline" size={20} color="#009688" />
                            </View>
                            <Text style={styles.settingText}>Notifications</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#CCC" />
                    </TouchableOpacity>
                    
                    <View style={styles.divider} />

                    <TouchableOpacity style={styles.settingRow} onPress={handleLogout}>
                        <View style={styles.settingLeft}>
                            <View style={[styles.iconBox, { backgroundColor: '#FFEBEE' }]}>
                                <Ionicons name="log-out-outline" size={20} color="#D32F2F" />
                            </View>
                            <Text style={[styles.settingText, { color: '#D32F2F' }]}>Log Out</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>

            </ScrollView>
        )}
      </View>
    </SafeScreen>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  // --- HEADER STYLES ---
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    zIndex: 10,
    elevation: 10,
    justifyContent: 'center',
  },
  topGradient: { ...StyleSheet.absoluteFillObject },
  
  menuBtn: {
    position: "absolute",
    top: 40,
    left: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    width: 80,
    zIndex: 20,
  },
  actionBtn: {
    position: "absolute",
    top: 40,
    right: 16,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFF",
    width: 40, 
    height: 40,
    borderRadius: 20,
    zIndex: 20,
  },
  headerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    alignSelf: 'center',
    marginTop: 20,
  },

  // --- CONTENT ---
  scrollContent: { 
    paddingTop: 100, 
    paddingBottom: 40 
  },

  profileSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  profilePic: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#FFF',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#415E66',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  infoContainer: { alignItems: 'center' },
  userName: { fontSize: 22, fontWeight: '700', color: '#2D3436' },
  nameInput: { fontSize: 22, fontWeight: '700', color: '#2D3436', borderBottomWidth: 1, borderBottomColor: '#415E66', textAlign: 'center', minWidth: 150 },
  userEmail: { fontSize: 14, color: '#636E72', marginTop: 4 },

  sectionContainer: { marginBottom: 24, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#415E66', marginBottom: 12 },

  streakCard: { borderRadius: 16, overflow: 'hidden', elevation: 3 },
  streakGradient: { padding: 20 },
  streakContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streakLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  streakCount: { fontSize: 18, fontWeight: '800', color: '#FFF' },
  streakSub: { fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  streakRight: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  streakNext: { color: '#FFF', fontSize: 12, fontWeight: '600' },

  badgesScroll: { paddingBottom: 10 },
  badgeContainer: { alignItems: 'center', marginRight: 20, width: 70 },
  badgeCircle: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  badgeName: { fontSize: 11, color: '#2D3436', textAlign: 'center', fontWeight: '500' },

  settingsCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 8, elevation: 1 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  settingText: { fontSize: 15, fontWeight: '500', color: '#2D3436' },
  divider: { height: 1, backgroundColor: '#F0F0F0', marginHorizontal: 12 },

  versionText: { textAlign: 'center', color: '#B0BEC5', fontSize: 12, marginTop: 10 },
})