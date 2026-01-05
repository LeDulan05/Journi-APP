"use client"

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Animated,
  PanResponder,
  Dimensions,
} from "react-native"
import MapView from "react-native-maps"
import { useNavigation } from "@react-navigation/native"
import { LinearGradient } from "expo-linear-gradient"
import { Ionicons } from "@expo/vector-icons"
import { useState, useRef, useEffect, useCallback } from "react"
import * as Location from "expo-location"
import { SafeScreen } from "../components/safe-screen"
import { apiClient } from "../utils/api"
import { storageManager } from "../utils/storage" // <--- Import this
import { useFocusEffect } from "@react-navigation/native"
import { Link } from "expo-router"

const SCREEN_HEIGHT = Dimensions.get("window").height
const SHEET_MAX_HEIGHT = SCREEN_HEIGHT * 0.45
const SHEET_MIN_HEIGHT = 90

export default function Dashboard() {
  const navigation = useNavigation()
  const [selectedTransport, setSelectedTransport] = useState("Walk")
  const [location, setLocation] = useState(null)
  const [recentTrips, setRecentTrips] = useState([])
  const [statsData, setStatsData] = useState({ co2: 0, greenScore: 80 })
  // We don't need 'user' from useAuth here anymore for fetching data
  
  const translateY = useRef(new Animated.Value(SHEET_MAX_HEIGHT - SHEET_MIN_HEIGHT)).current

  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 10,
    onPanResponderMove: (_, gesture) => {
      let newY = SHEET_MAX_HEIGHT - SHEET_MIN_HEIGHT + gesture.dy
      if (newY < 0) newY = 0
      if (newY > SHEET_MAX_HEIGHT - SHEET_MIN_HEIGHT) newY = SHEET_MAX_HEIGHT - SHEET_MIN_HEIGHT
      translateY.setValue(newY)
    },
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dy < -80) {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
        }).start()
      } else {
        Animated.spring(translateY, {
          toValue: SHEET_MAX_HEIGHT - SHEET_MIN_HEIGHT,
          useNativeDriver: true,
        }).start()
      }
    },
  })

  const transportModes = [
    { name: "Walk", icon: "walk", color: "#3FA73F" },
    { name: "Bike", icon: "bicycle", color: "#3FA73F" },
    { name: "Bus", icon: "bus", color: "#82BCCC" },
    { name: "Train", icon: "train", color: "#82BCCC" },
    { name: "Car", icon: "car", color: "#DC2626" },
  ]

  useEffect(() => {
    ;(async () => {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== "granted") return
      const currentLocation = await Location.getCurrentPositionAsync({})
      setLocation(currentLocation.coords)
    })()
  }, [])

  useFocusEffect(
    useCallback(() => {
      const loadTrips = async () => {
        try {
          // 1. Get the Correct Integer ID from Storage
          const storedId = await storageManager.getUserId()
          
          if (!storedId) {
             console.log("[v0] No User ID found in storage yet.")
             return
          }

          // 2. Fetch trips using that ID
          const tripsResponse = await apiClient.getTrips(storedId)
          
          const tripsArray = tripsResponse.trips || tripsResponse || []

          setRecentTrips(tripsArray)

          const totalCo2 = tripsArray.reduce((sum, trip) => sum + Number(trip.co2_saved || 0), 0)
          
          setStatsData({
            co2: totalCo2.toFixed(1),
            greenScore: calculateGreenScore(tripsArray),
          })
        } catch (error) {
          console.error("[v0] Error loading trips:", error)
        }
      }

      loadTrips()
    }, []),
  )

  const calculateGreenScore = (trips) => {
    if (!trips || trips.length === 0) return 0
    const ecoTrips = trips.filter((trip) =>
      ["Walk", "Bike", "Bus", "Train", "walking", "biking", "bus", "train"].includes(trip.transport_mode),
    )
    return Math.round((ecoTrips.length / trips.length) * 100)
  }

  const getTransportIcon = (mode) => {
    const icons = { 
        Walk: "walk", walking: "walk",
        Bike: "bicycle", biking: "bicycle",
        Bus: "bus", bus: "bus",
        Train: "train", train: "train",
        Car: "car", driving: "car"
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
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' });
  }

  return (
    <SafeScreen>
      <View style={styles.container}>
        {/*MAP BACKGROUND*/}
        {location && (
          <MapView
            style={styles.map}
            region={{
              latitude: location.latitude,
              longitude: location.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
            showsUserLocation
            scrollEnabled={false}
            zoomEnabled={false}
          />
        )}

        {/*TOP BAR*/}
        <View style={styles.topBar}>
          <LinearGradient
            colors={["#415E66", "#82BCCC", "#D8E3DF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topGradient}
          />

          <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.openDrawer()}>
            <Image source={require("../assets/images/hellokitty.jpg")} style={styles.avatar} />
            <Ionicons name="menu" size={22} color="#000" />
          </TouchableOpacity>
        </View>

        {/*STATS CARDS - Right Side*/}
        <View style={styles.statsColumn}>
          {/*CO2 SAVED*/}
          <View style={styles.statCard}>
            <Ionicons name="leaf-outline" size={22} color="#415E66" />
            <View style={styles.statText}>
              <Text style={styles.statValue}>
                <Text style={styles.statNumber}>{statsData.co2}</Text> kg
              </Text>
              <Text style={styles.statLabel}>CO₂ Saved</Text>
            </View>
          </View>

          {/*GREEN SCORE*/}
          <View style={styles.statCard}>
            <Ionicons name="trending-up" size={22} color="#415E66" />
            <View style={styles.statText}>
              <Text style={styles.statValue}>
                <Text style={styles.statNumber}>{statsData.greenScore}</Text>%
              </Text>
              <Text style={styles.statLabel}>Green Score</Text>
            </View>
          </View>
        </View>

        {/*TRANSPORT MODE SELECTOR - Above Start Button*/}
        <View style={styles.transportSelector}>
          {transportModes.map((mode) => (
            <TouchableOpacity
              key={mode.name}
              style={[styles.transportBtn, selectedTransport === mode.name && styles.transportBtnActive]}
              onPress={() => setSelectedTransport(mode.name)}
            >
              <Ionicons name={mode.icon} size={20} color={selectedTransport === mode.name ? "#FFF" : mode.color} />
              <Text style={[styles.transportLabel, selectedTransport === mode.name && styles.transportLabelActive]}>
                {mode.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/*START BUTTON - Center Bottom*/}
        <TouchableOpacity
          style={[styles.startBtn, { backgroundColor: "#3FA73F" }]}
          onPress={() => navigation.navigate("active-trip", { transportMode: selectedTransport })}
        >
          <Text style={styles.startText}>START JOURNI</Text>
        </TouchableOpacity>

        {/*BOTTOM SHEET - Recent Trips*/}
        <Animated.View style={[styles.bottomSheet, { transform: [{ translateY }] }]} {...panResponder.panHandlers}>
          {/*DRAG HANDLE*/}
          <View style={styles.sheetHandle} />

          {/*HEADER ROW*/}
          <View style={styles.sheetTopRow}>
            <TouchableOpacity style={styles.searchCircle}>
              <Ionicons name="search" size={20} color="#415E66" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.homeBtn}>
              <Ionicons name="home" size={18} color="#415E66" />
              <Text style={styles.homeText}>Dashboard</Text>
            </TouchableOpacity>
          </View>

          {/*RECENT TRIPS*/}
          <ScrollView 
            showsVerticalScrollIndicator={false} 
            contentContainerStyle={{ paddingBottom: 20 }}
            style={{ flex: 1 }}
          >
            <View style={styles.listHeaderRow}>
               <Text style={styles.sheetTitle}>Last 10 Journeys</Text>
               <TouchableOpacity onPress={() => navigation.navigate("history")}>
                 <Link href="/activity" style={styles.seeAllText}>See All</Link>
               </TouchableOpacity>
            </View>

            {recentTrips.length > 0 ? (
              recentTrips.slice(0, 10).map((trip) => {
                const iconColor = getTransportColor(trip.transport_mode);
                
                return (
                  <TouchableOpacity 
                    key={trip.id} 
                    style={styles.logItem}
                    onPress={() => navigation.navigate("trip-detail", { trip})}
                  >
                    <View style={[styles.logIconBg, { backgroundColor: iconColor + "20" }]}> 
                      <Ionicons name={getTransportIcon(trip.transport_mode)} size={20} color={iconColor} />
                    </View>

                    <View style={{ flex: 1, justifyContent: 'center' }}>
                      <Text style={styles.logTitle}>
                        {trip.name || `${trip.transport_mode} Trip`}
                      </Text>
                      
                      <Text style={styles.logSub}>
                        {formatDate(trip.created_at)} • {Number(trip.distance || 0).toFixed(1)} km
                      </Text>
                    </View>

                    <View style={styles.co2Badge}>
                        <Ionicons name="leaf" size={10} color="#3FA73F" style={{marginRight: 2}} />
                        <Text style={styles.logCO2}>{Number(trip.co2_saved || 0).toFixed(1)} kg</Text>
                    </View>
                  </TouchableOpacity>
                )
              })
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="footsteps-outline" size={40} color="rgba(255,255,255,0.3)" />
                <Text style={styles.emptyText}>No journeys yet.</Text>
                <Text style={styles.emptySubText}>Start walking to save CO₂!</Text>
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </SafeScreen>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    zIndex: 10,
    elevation: 10,
  },
  topGradient: {
    ...StyleSheet.absoluteFillObject,
  },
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
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  statsColumn: {
    position: "absolute",
    top: 110,
    right: 16,
    gap: 12,
    zIndex: 20,
    elevation: 20,
  },
  statCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    width: 150,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  statText: {
    marginLeft: 8,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "500",
    color: "#415E66",
  },
  statNumber: {
    fontWeight: "800",
  },
  statLabel: {
    fontSize: 11,
    color: "#353531",
  },
  startBtn: {
    position: "absolute",
    bottom: 110,
    alignSelf: "center",
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 30,
    zIndex: 30,
    elevation: 6,
  },
  startText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  bottomSheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: SHEET_MAX_HEIGHT,
    backgroundColor: "#415E66",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 10,
    zIndex: 30,
    elevation: 30,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 10,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#FFF",
    alignSelf: "center",
    marginBottom: 8,
  },
  sheetTopRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  searchCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  homeBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
  },
  homeText: {
    marginLeft: 6,
    fontWeight: "600",
    color: "#415E66",
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
    marginTop: 5,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  seeAllText: {
    color: "#B0D4DE",
    fontSize: 12,
    fontWeight: "600",
  },
  logItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 8,
    marginHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
  },
  logIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  logTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  logSub: {
    fontSize: 12,
    color: "#B0D4DE",
  },
  co2Badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  logCO2: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFF",
  },
  transportSelector: {
    position: "absolute",
    bottom: 180,
    alignSelf: "center",
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 25,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  transportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "transparent",
  },
  transportBtnActive: {
    backgroundColor: "#415E66",
  },
  transportLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#415E66",
  },
  transportLabelActive: {
    color: "#FFF",
  },
  emptyContainer: {
    paddingHorizontal: 16,
    paddingVertical: 40,
    justifyContent: "center",
    alignItems: "center",
    opacity: 0.7,
  },
  emptyText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 10,
  },
  emptySubText: {
    color: "#B0D4DE",
    fontSize: 13,
  },
})