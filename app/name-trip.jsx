"use client"

import { View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView } from "react-native"
import { useRoute, useNavigation } from "@react-navigation/native"
import { LinearGradient } from "expo-linear-gradient"
import { Ionicons } from "@expo/vector-icons"
import { useState } from "react"
import { apiClient } from "../utils/api"

export default function NameTrip() {
  const route = useRoute()
  const navigation = useNavigation()
  const [tripName, setTripName] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  const { tripId, transportMode, distanceKm, elapsedTime } = route.params || {}

  const handleSaveName = async () => {
    if (!tripName.trim()) {
      alert("Please enter a trip name")
      return
    }

    setIsSaving(true)
    try {
      await apiClient.updateTrip(tripId, false, tripName)
      navigation.navigate("home")
    } catch (error) {
      console.error("[v0] Error saving trip name:", error)
      alert("Failed to save trip name")
    } finally {
      setIsSaving(false)
    }
  }

  const handleSkip = () => {
    navigation.navigate("home")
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
        <Text style={styles.headerTitle}>Name Your Trip</Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/*TRIP SUMMARY CARD*/}
        <View style={styles.summaryCard}>
          <View style={styles.transportIcon}>
            <Ionicons
              name={
                transportMode === "Walk"
                  ? "walk"
                  : transportMode === "Bike"
                    ? "bicycle"
                    : transportMode === "Bus"
                      ? "bus"
                      : transportMode === "Train"
                        ? "train"
                        : transportMode === "Car"
                          ? "car"
                          : "pin"
              }
              size={32}
              color="#3FA73F"
            />
          </View>
          <Text style={styles.summaryText}>
            {distanceKm.toFixed(2)} km • {Math.floor(elapsedTime / 60)} min
          </Text>
        </View>

        {/*NAME INPUT SECTION*/}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Give this trip a name</Text>
          <Text style={styles.inputHelper}>E.g., "Walk to School", "Commute", "Weekend Bike Ride"</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter trip name..."
            placeholderTextColor="#999"
            value={tripName}
            onChangeText={setTripName}
            maxLength={50}
          />

          <Text style={styles.charCount}>{tripName.length}/50</Text>
        </View>

        {/*QUICK SUGGESTIONS*/}
        <View style={styles.suggestionsSection}>
          <Text style={styles.suggestionsTitle}>Quick suggestions:</Text>
          {[`${transportMode} to Work`, `${transportMode} to School`, `Evening ${transportMode}`, "Errand Run"].map(
            (suggestion, idx) => (
              <TouchableOpacity key={idx} style={styles.suggestionBtn} onPress={() => setTripName(suggestion)}>
                <Ionicons name="add-circle-outline" size={20} color="#415E66" />
                <Text style={styles.suggestionText}>{suggestion}</Text>
              </TouchableOpacity>
            ),
          )}
        </View>

        {/*BUTTONS*/}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.primaryBtn, isSaving && styles.disabledBtn]}
            onPress={handleSaveName}
            disabled={isSaving}
          >
            <Text style={styles.btnText}>{isSaving ? "Saving..." : "Save & Continue"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleSkip} disabled={isSaving}>
            <Text style={styles.btnSecondaryText}>Skip for Now</Text>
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
    paddingBottom: 24,
    paddingHorizontal: 16,
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#000",
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },

  summaryCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 12,
    marginBottom: 24,
    elevation: 2,
  },

  transportIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#E8F5E9",
    justifyContent: "center",
    alignItems: "center",
  },

  summaryText: {
    fontSize: 16,
    color: "#353531",
    fontWeight: "600",
  },

  inputSection: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
  },

  inputLabel: {
    fontSize: 18,
    fontWeight: "700",
    color: "#415E66",
    marginBottom: 8,
  },

  inputHelper: {
    fontSize: 14,
    color: "#666",
    marginBottom: 16,
  },

  input: {
    borderWidth: 2,
    borderColor: "#D8E3DF",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000",
    marginBottom: 8,
  },

  charCount: {
    fontSize: 12,
    color: "#999",
    textAlign: "right",
  },

  suggestionsSection: {
    marginBottom: 24,
  },

  suggestionsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#415E66",
    marginBottom: 12,
  },

  suggestionBtn: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    elevation: 2,
  },

  suggestionText: {
    fontSize: 15,
    color: "#415E66",
    fontWeight: "600",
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

  disabledBtn: {
    opacity: 0.6,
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
