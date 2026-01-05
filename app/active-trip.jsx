"use client"

import { View, Text, TouchableOpacity, StyleSheet } from "react-native"
import * as Location from "expo-location"
import { useEffect, useRef, useState, useCallback } from "react"
import { LinearGradient } from "expo-linear-gradient"
import { useNavigation, useRoute, useFocusEffect } from "@react-navigation/native"
import { Ionicons } from "@expo/vector-icons"
import MapView, { Marker, Polyline } from "react-native-maps"
import { apiClient } from "../utils/api"
import { storageManager } from "../utils/storage"

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export default function ActiveTrip() {
  const [location, setLocation] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)
  const navigation = useNavigation()
  const route = useRoute()
  const [distanceKm, setDistanceKm] = useState(0)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [routeCoordinates, setRouteCoordinates] = useState([])
  const [lastLocation, setLastLocation] = useState(null)
  const [isActive, setIsActive] = useState(true)
  const startTimeRef = useRef(null)
  const transportMode = route.params?.transportMode || "Walk"
  const subscriptionRef = useRef(null)
  const timerIntervalRef = useRef(null)
  const coordinatesWithTimestampRef = useRef([])
  const mapRef = useRef(null)

  useFocusEffect(
    useCallback(() => {
      setIsActive(true)
      setDistanceKm(0)
      setElapsedTime(0)
      setRouteCoordinates([])
      setLastLocation(null)
      coordinatesWithTimestampRef.current = []
      startTimeRef.current = Date.now()

      return () => {
        setIsActive(false)
        if (subscriptionRef.current) subscriptionRef.current.remove()
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
      }
    }, []),
  )

  useEffect(() => {
    ;(async () => {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== "granted") {
        setErrorMsg("Permission denied.")
        return
      }

      const currentLocation = await Location.getCurrentPositionAsync({})
      setLocation(currentLocation.coords)
      setLastLocation(currentLocation.coords)
      setRouteCoordinates([currentLocation.coords])
      coordinatesWithTimestampRef.current = [
        {
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
          altitude: currentLocation.coords.altitude,
          accuracy: currentLocation.coords.accuracy,
          timestamp: new Date().toISOString(),
        },
      ]
      startTimeRef.current = Date.now()

      if (mapRef.current && currentLocation.coords) {
        mapRef.current.animateToRegion({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        })
      }
    })()
  }, [])

  useEffect(() => {
    if (!isActive) return

    let isMounted = true
    ;(async () => {
      const { status } = await Location.getForegroundPermissionsAsync()
      if (status !== "granted") return

      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 5,
        },
        (newLocation) => {
          if (!isMounted) return

          const { latitude, longitude } = newLocation.coords

          setLocation({ latitude, longitude })

          setLastLocation((prevLocation) => {
            if (prevLocation) {
              const delta = getDistanceKm(prevLocation.latitude, prevLocation.longitude, latitude, longitude)
              setDistanceKm((prev) => prev + delta)
            }
            return { latitude, longitude }
          })

          setRouteCoordinates((prev) => [...prev, { latitude, longitude }])
          coordinatesWithTimestampRef.current.push({
            latitude,
            longitude,
            altitude: newLocation.coords.altitude,
            accuracy: newLocation.coords.accuracy,
            timestamp: new Date().toISOString(),
          })

          if (mapRef.current) {
            mapRef.current.animateToRegion({
              latitude,
              longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            })
          }
        },
      )

      subscriptionRef.current = sub

      timerIntervalRef.current = setInterval(() => {
        if (isMounted && startTimeRef.current) {
          setElapsedTime(Math.floor((Date.now() - startTimeRef.current) / 1000))
        }
      }, 1000)
    })()

    return () => {
      isMounted = false
      if (subscriptionRef.current) subscriptionRef.current.remove()
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
    }
  }, [isActive])

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours > 0 ? hours + ":" : ""}${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const co2Saved = (distanceKm * 0.21).toFixed(2)
  const moneySaved = (distanceKm * 10).toFixed(2)

  const handleStopJourney = async () => {
    setIsActive(false)

    try {
      const userId = await storageManager.getUserId()
      if (!userId) {
        console.error("[v0] No user ID found")
        navigation.navigate("post-trip-summary", {
          distanceKm,
          elapsedTime,
          co2Saved,
          transportMode,
          routeCoordinates,
          tripId: null,
        })
        return
      }

      const finalCoordinates = [...coordinatesWithTimestampRef.current];
        if (finalCoordinates.length < 2 && location) {
          finalCoordinates.push({
          latitude: location.latitude,
          longitude: location.longitude,
          timestamp: new Date().toISOString(),
        })
      }

      const tripData = {
        userId,
        transportMode,
        startTime: new Date(startTimeRef.current).toISOString(),
        endTime: new Date().toISOString(),
        durationSeconds: elapsedTime,
        distanceKm: Number.parseFloat(distanceKm.toFixed(2)),
        co2SavedKg: Number.parseFloat(co2Saved),
        moneySaved: Number.parseFloat(moneySaved),
        coordinates: coordinatesWithTimestampRef.current,
      }

      const savedTrip = await apiClient.saveTrip(tripData)
      console.log("[v0] Trip saved successfully:", savedTrip)

      navigation.navigate("post-trip-summary", {
        distanceKm,
        elapsedTime,
        co2Saved,
        transportMode,
        routeCoordinates,
        tripId: savedTrip.tripId, 
      })
    } catch (error) {
      console.error("[v0] Error stopping journey:", error)
      navigation.navigate("post-trip-summary", {
        distanceKm,
        elapsedTime,
        co2Saved,
        transportMode,
        routeCoordinates,
        tripId: null,
      })
    }
  }

  if (errorMsg) {
    return (
      <View style={styles.center}>
        <Text>{errorMsg}</Text>
      </View>
    )
  }

  if (!location) {
    return (
      <View style={styles.center}>
        <Text>Getting location...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        <Marker
          coordinate={{
            latitude: location.latitude,
            longitude: location.longitude,
          }}
          title="Current Location"
          pinColor="#0084FF"
        />

        {routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#0084FF"
            strokeWidth={3}
            geodesic
            lineDashPattern={[0]}
          />
        )}
      </MapView>

      <View style={styles.topBar}>
        <LinearGradient
          colors={["#415E66", "#82BCCC", "#D8E3DF"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topGradient}
        />

        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Active Trip</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Time</Text>
          <Text style={styles.statValue}>{formatTime(elapsedTime)}</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Distance</Text>
          <Text style={styles.statValue}>{distanceKm.toFixed(2)} km</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>CO₂ Saved</Text>
          <Text style={styles.statValue}>{co2Saved} kg</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.stopBtn} onPress={handleStopJourney}>
        <Text style={styles.stopText}>STOP JOURNEY</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    zIndex: 10,
    elevation: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  topGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  backBtn: {
    position: "absolute",
    left: 16,
    top: 40,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  statsContainer: {
    position: "absolute",
    top: 110,
    left: 16,
    right: 16,
    flexDirection: "row",
    gap: 10,
    zIndex: 20,
    elevation: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  statLabel: {
    fontSize: 11,
    color: "#353531",
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#415E66",
  },
  stopBtn: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
    backgroundColor: "#DC2626",
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 30,
    zIndex: 30,
    elevation: 6,
  },
  stopText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
})