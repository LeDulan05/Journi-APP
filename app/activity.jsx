"use client"

import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Image } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { useState, useCallback } from "react"
import { useNavigation, useFocusEffect } from "@react-navigation/native"
import { LinearGradient } from "expo-linear-gradient"
import { SafeScreen } from "../components/safe-screen"
import { apiClient } from "../utils/api"
import { storageManager } from "../utils/storage"

export default function Activity() {
  const navigation = useNavigation()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)

  useFocusEffect(
    useCallback(() => {
      const loadTrips = async () => {
        try {
          setLoading(true)
          
          // 1. Get correct User ID from storage
          const userId = await storageManager.getUserId()
          
          if (!userId) {
              setLoading(false)
              return
          }

          // 2. Fetch all trips (limit 100 for now)
          const response = await apiClient.getTrips(userId, 100)
          const tripsArray = response.trips || response || []
          
          setTrips(tripsArray)
        } catch (error) {
          console.error("[v0] Error loading trips:", error)
        } finally {
          setLoading(false)
        }
      }

      loadTrips()
    }, []),
  )

  const getTransportIcon = (mode) => {
    const icons = {
      Walk: "walk", walking: "walk",
      Bike: "bicycle", biking: "bicycle",
      Bus: "bus", bus: "bus",
      Train: "train", train: "train",
      Car: "car", driving: "car",
    }
    return icons[mode] || "pin"
  }

  const getTransportColor = (mode) => {
    const normalizedMode = mode?.toLowerCase();
    if (normalizedMode === 'car' || normalizedMode === 'driving') return "#DC2626"; 
    if (normalizedMode === 'bus' || normalizedMode === 'train') return "#82BCCC"; 
    return "#3FA73F"; 
  }

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString)
    const options = { month: "short", day: "numeric", year: "numeric", hour: '2-digit', minute:'2-digit' }
    return date.toLocaleDateString("en-US", options)
  }

  const formatTime = (minutes) => {
    if (!minutes) return "0m"
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}m`
  }

  return (
    <SafeScreen>
      <View style={styles.container}>
        
        {/* --- HEADER (MATCHING DASHBOARD & PROFILE) --- */}
        <View style={styles.topBar}>
          <LinearGradient
            colors={["#415E66", "#82BCCC", "#D8E3DF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topGradient}
          />

          {/* Menu Button (Left) */}
          <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.openDrawer()}>
            {/* Hello Kitty Avatar */}
            <Image source={require("../assets/images/hellokitty.jpg")} style={styles.headerAvatar} />
            <Ionicons name="menu" size={22} color="#000" />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Activity Log</Text>

          {/* Placeholder for symmetry (optional) */}
          <View style={{ width: 80 }} />
        </View>

        {/* CONTENT */}
        {loading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#415E66" />
          </View>
        ) : trips.length === 0 ? (
          <View style={styles.centerContent}>
            <Ionicons name="document-outline" size={48} color="#A0ABA3" />
            <Text style={styles.emptyText}>No journeys yet</Text>
            <Text style={styles.emptySubText}>Start your first journey to see it here</Text>
          </View>
        ) : (
          <ScrollView 
            style={styles.content} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
          >
            {trips.map((trip) => (
              <TouchableOpacity
                key={trip.id}
                style={styles.tripCard}
                onPress={() => navigation.navigate("trip-detail", { trip })}
              >
                <View style={styles.tripHeader}>
                  <View
                    style={[styles.iconContainer, { backgroundColor: `${getTransportColor(trip.transport_mode)}20` }]}
                  >
                    <Ionicons
                      name={getTransportIcon(trip.transport_mode)}
                      size={20}
                      color={getTransportColor(trip.transport_mode)}
                    />
                  </View>

                  <View style={styles.tripInfo}>
                    <Text style={styles.tripTitle}>{trip.name || `${trip.transport_mode} Trip`}</Text>
                    <Text style={styles.tripDate}>{formatDate(trip.created_at)}</Text>
                  </View>

                  <View style={styles.tripStats}>
                    <Text style={styles.tripDistance}>{Number(trip.distance || 0).toFixed(1)} km</Text>
                    <Text style={styles.tripTime}>{formatTime(trip.duration_minutes)}</Text>
                  </View>
                </View>

                <View style={styles.tripFooter}>
                  <View style={styles.co2Badge}>
                    <Ionicons name="leaf" size={14} color="#3FA73F" />
                    <Text style={styles.co2Text}>{Number(trip.co2_saved || 0).toFixed(2)} kg CO₂</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#A0ABA3" />
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    </SafeScreen>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  // --- HEADER STYLES ---
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    zIndex: 10,
    elevation: 10,
    flexDirection: 'row', // Align items horizontally
    alignItems: 'center',
    justifyContent: 'space-between', // Space out Menu, Title, Placeholder
  },
  topGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  menuBtn: {
    marginLeft: 16,
    marginTop: 20, // Push down for status bar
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
  headerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginTop: 20,
  },

  // --- CONTENT STYLES ---
  content: {
    flex: 1,
    marginTop: 100, // Push content below header
    paddingHorizontal: 16,
  },

  centerContent: {
    flex: 1,
    marginTop: 100,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },

  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#415E66",
    marginTop: 12,
  },

  emptySubText: {
    fontSize: 13,
    color: "#A0ABA3",
  },

  tripCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },

  tripHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  tripInfo: {
    flex: 1,
  },

  tripTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#415E66",
  },

  tripDate: {
    fontSize: 12,
    color: "#A0ABA3",
    marginTop: 4,
  },

  tripStats: {
    alignItems: "flex-end",
  },

  tripDistance: {
    fontSize: 14,
    fontWeight: "700",
    color: "#415E66",
  },

  tripTime: {
    fontSize: 11,
    color: "#A0ABA3",
    marginTop: 2,
  },

  tripFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },

  co2Badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  co2Text: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3FA73F",
  },
})