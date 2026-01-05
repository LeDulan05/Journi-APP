"use client"

import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native"
import { useRoute, useNavigation } from "@react-navigation/native"
import { LinearGradient } from "expo-linear-gradient"
import { Ionicons } from "@expo/vector-icons"
import { useState } from "react"
import { useAuth } from "@clerk/clerk-expo"
import { apiClient } from "../utils/api"

export default function PostTripSummary() {
  const route = useRoute()
  const navigation = useNavigation()
  const [isFavorite, setIsFavorite] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const { user } = useAuth()

  const {
    distanceKm = 0,
    elapsedTime = 0,
    co2Saved = "0",
    transportMode = "Walk",
    routeCoordinates = [],
    tripId = null,
  } = route.params || {}

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours > 0 ? hours + ":" : ""}${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const getTransportIcon = (mode) => {
    switch (mode) {
      case "Walk":
        return "walk"
      case "Bike":
        return "bicycle"
      case "Bus":
        return "bus"
      case "Train":
        return "train"
      case "Car":
        return "car"
      default:
        return "pin"
    }
  }

  const moneySaved = (distanceKm * 10).toFixed(2) // Mock calculation

  const handleFavorite = async () => {
    if (!tripId) {
      setIsFavorite(!isFavorite)
      return
    }

    setIsSaving(true)
    try {
      await apiClient.updateTrip(tripId, !isFavorite)
      setIsFavorite(!isFavorite)
    } catch (error) {
      console.error("[v0] Error updating trip:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleNavigation = () => {
    navigation.navigate("name-trip", {
      tripId,
      transportMode,
      distanceKm,
      elapsedTime,
    })
  }

  return (
    <View style={styles.container}>
      {/*HEADER*/}
      <LinearGradient
        colors={["#415E66", "#82BCCC", "#D8E3DF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => navigation.navigate("home")} style={styles.closeBtn}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trip Summary</Text>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/*TRIP HEADER*/}
        <View style={styles.tripHeader}>
          <View style={styles.transportInfo}>
            <View style={styles.transportIcon}>
              <Ionicons name={getTransportIcon(transportMode)} size={28} color="#3FA73F" />
            </View>
            <Text style={styles.transportMode}>{transportMode}</Text>
          </View>
          <TouchableOpacity onPress={handleFavorite} disabled={isSaving}>
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={24}
              color={isFavorite ? "#DC2626" : "#415E66"}
            />
          </TouchableOpacity>
        </View>

        {/*MAIN STATS*/}
        <View style={styles.statsGrid}>
          <View style={styles.gridCard}>
            <Text style={styles.gridLabel}>Time</Text>
            <Text style={styles.gridValue}>{formatTime(elapsedTime)}</Text>
          </View>
          <View style={styles.gridCard}>
            <Text style={styles.gridLabel}>Distance</Text>
            <Text style={styles.gridValue}>{distanceKm.toFixed(2)} km</Text>
          </View>
          <View style={styles.gridCard}>
            <Text style={styles.gridLabel}>Speed</Text>
            <Text style={styles.gridValue}>
              {elapsedTime > 0 ? (distanceKm / (elapsedTime / 3600)).toFixed(1) : "0"} km/h
            </Text>
          </View>
          <View style={styles.gridCard}>
            <Text style={styles.gridLabel}>CO₂ Saved</Text>
            <Text style={styles.gridValue}>{co2Saved} kg</Text>
          </View>
        </View>

        {/*SUSTAINABILITY IMPACT*/}
        <View style={styles.impactSection}>
          <Text style={styles.sectionTitle}>🌱 Sustainability Impact</Text>
          <View style={styles.impactCard}>
            <View style={styles.impactRow}>
              <Ionicons name="leaf" size={20} color="#3FA73F" />
              <Text style={styles.impactText}>
                This {transportMode.toLowerCase()} commute saved {co2Saved} kg CO₂ vs driving
              </Text>
            </View>
          </View>
          <View style={styles.impactCard}>
            <View style={styles.impactRow}>
              <Ionicons name="cash" size={20} color="#3FA73F" />
              <Text style={styles.impactText}>
                You saved ₱{moneySaved} using {transportMode}
              </Text>
            </View>
          </View>
        </View>

        {/*AI INSIGHTS*/}
        <View style={styles.insightSection}>
          <Text style={styles.sectionTitle}>💡 AI Insights</Text>
          <View style={styles.insightCard}>
            <Text style={styles.insightText}>
              This trip was {(elapsedTime / 60).toFixed(0)} minutes. Your average commute is about 25 minutes.
            </Text>
          </View>
        </View>

        {/*BUTTONS*/}
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleNavigation}>
            <Text style={styles.btnText}>Name Your Trip</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.navigate("analytics")}>
            <Text style={styles.btnSecondaryText}>View Analytics</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  header: {
    paddingTop: 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },

  tripHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 20,
    marginBottom: 20,
    elevation: 2,
  },

  transportInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  transportIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#E8F5E9",
    justifyContent: "center",
    alignItems: "center",
  },

  transportMode: {
    fontSize: 18,
    fontWeight: "700",
    color: "#415E66",
  },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },

  gridCard: {
    width: "48%",
    backgroundColor: "#FFF",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    elevation: 2,
  },

  gridLabel: {
    fontSize: 12,
    color: "#353531",
    marginBottom: 6,
  },

  gridValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#415E66",
  },

  impactSection: {
    marginBottom: 20,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#415E66",
    marginBottom: 12,
  },

  impactCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    elevation: 2,
  },

  impactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  impactText: {
    flex: 1,
    fontSize: 14,
    color: "#353531",
    lineHeight: 20,
  },

  insightSection: {
    marginBottom: 24,
  },

  insightCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },

  insightText: {
    fontSize: 14,
    color: "#353531",
    lineHeight: 20,
  },

  buttonContainer: {
    gap: 12,
    marginBottom: 20,
  },

  primaryBtn: {
    backgroundColor: "#3FA73F",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },

  btnText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },

  secondaryBtn: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#415E66",
  },

  btnSecondaryText: {
    color: "#415E66",
    fontSize: 16,
    fontWeight: "600",
  },
})
