"use client"

import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Image } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { Ionicons } from "@expo/vector-icons"
import { useNavigation, useFocusEffect } from "@react-navigation/native"
import { useState, useCallback, useMemo } from "react"
import { SafeScreen } from "../components/safe-screen"
import { apiClient } from "../utils/api"
import { storageManager } from "../utils/storage"

export default function Analytics() {
  const navigation = useNavigation()
  const [loading, setLoading] = useState(true)

  // --- STATE ---
  const [transportData, setTransportData] = useState([])
  const [overview, setOverview] = useState({
    co2: "0",
    time: 0,
    distance: "0",
    money: "0"
  })
  const [greenPercentage, setGreenPercentage] = useState(0)

  // --- LOAD DATA ---
  useFocusEffect(
    useCallback(() => {
      const loadAnalytics = async () => {
        try {
          setLoading(true)
          const userId = await storageManager.getUserId()
          if (!userId) return

          const data = await apiClient.getAnalytics(userId)
          
          if (data && data.transportStats) {
             processAnalytics(data.transportStats)
          } else if (Array.isArray(data)) {
             processAnalytics(data)
          }
        } catch (error) {
          console.error("[v0] Error loading analytics:", error)
        } finally {
          setLoading(false)
        }
      }

      loadAnalytics()
    }, [])
  )

  const processAnalytics = (tStats) => {
    let totalCo2 = 0
    let totalTime = 0
    let totalDist = 0
    let ecoTrips = 0
    let totalTrips = 0

    const tData = tStats.map(item => {
        const count = parseInt(item.trip_count) || parseInt(item.total_trips) || 0
        const dist = parseFloat(item.total_distance) || 0
        const time = parseInt(item.total_duration) || parseInt(item.total_time) || 0
        const co2 = parseFloat(item.total_co2) || parseFloat(item.total_co2_saved) || 0

        totalTrips += count
        totalDist += dist
        totalTime += time
        totalCo2 += co2

        const mode = item.transport_mode || "Unknown"
        if (['Walk', 'Bike', 'Bus', 'Train', 'walk', 'bike', 'bus', 'train'].includes(mode)) {
            ecoTrips += count
        }

        return {
            mode: mode.charAt(0).toUpperCase() + mode.slice(1),
            trips: count,
            color: getTransportColor(mode)
        }
    })

    setOverview({
        co2: totalCo2.toFixed(1),
        time: totalTime,
        distance: totalDist.toFixed(1),
        money: (totalDist * 10).toFixed(0) 
    })
    
    setTransportData(tData.sort((a,b) => b.trips - a.trips))
    
    setGreenPercentage(totalTrips > 0 ? Math.round((ecoTrips / totalTrips) * 100) : 0)
  }

  const getTransportColor = (mode) => {
    const m = mode?.toLowerCase();
    if (m === 'walk') return "#3FA73F";
    if (m === 'bike' || m === 'bicycle') return "#2D8A2D";
    if (m === 'bus') return "#82BCCC";
    if (m === 'train') return "#415E66";
    if (m === 'car' || m === 'driving') return "#DC2626";
    return "#999";
  }

  const grandTotalTrips = useMemo(() => {
      return transportData.reduce((sum, item) => sum + item.trips, 0);
  }, [transportData]);

  return (
    <SafeScreen>
      <View style={styles.container}>
        
        {/* --- HEADER (MATCHING DASHBOARD) --- */}
        <View style={styles.topBar}>
          <LinearGradient
            colors={["#415E66", "#82BCCC", "#D8E3DF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topGradient}
          />
          
          {/* Menu Button (Left) */}
          <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.openDrawer()}>
            <Image source={require("../assets/images/hellokitty.jpg")} style={styles.headerAvatar} />
            <Ionicons name="menu" size={22} color="#000" />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Analytics</Text>
          
          {/* Placeholder for symmetry (Right) */}
          <View style={{ width: 80 }} />
        </View>

        {loading ? (
            <View style={styles.centerContent}>
                <ActivityIndicator size="large" color="#415E66" />
            </View>
        ) : (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* OVERVIEW */}
            <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Overview</Text>
                <View style={styles.overviewGrid}>
                <View style={styles.overviewCard}>
                    <Ionicons name="leaf" size={24} color="#3FA73F" style={{ marginBottom: 8 }} />
                    <Text style={styles.overviewValue}>{overview.co2} kg</Text>
                    <Text style={styles.overviewLabel}>CO₂ Saved</Text>
                </View>
                <View style={styles.overviewCard}>
                    <Ionicons name="timer" size={24} color="#415E66" style={{ marginBottom: 8 }} />
                    <Text style={styles.overviewValue}>{overview.time} min</Text>
                    <Text style={styles.overviewLabel}>Total Time</Text>
                </View>
                <View style={styles.overviewCard}>
                    <Ionicons name="footsteps-outline" size={24} color="#3FA73F" style={{ marginBottom: 8 }} />
                    <Text style={styles.overviewValue}>{overview.distance} km</Text>
                    <Text style={styles.overviewLabel}>Distance</Text>
                </View>
                <View style={styles.overviewCard}>
                    <Ionicons name="cash" size={24} color="#3FA73F" style={{ marginBottom: 8 }} />
                    <Text style={styles.overviewValue}>₱{overview.money}</Text>
                    <Text style={styles.overviewLabel}>Saved</Text>
                </View>
                </View>
            </View>

            {/* TRANSPORT BREAKDOWN */}
            <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Transport Mode Breakdown</Text>
                
                {transportData.length > 0 ? transportData.map((item, index) => (
                <View key={index} style={styles.transportRow}>
                    <View style={[styles.modeIndicator, { backgroundColor: item.color }]} />
                    <Text style={styles.modeName}>{item.mode}</Text>
                    
                    <View style={styles.progressBar}>
                        <View
                            style={[styles.progressFill, { 
                                width: grandTotalTrips > 0 ? `${(item.trips / grandTotalTrips) * 100}%` : '0%', 
                                backgroundColor: item.color 
                            }]}
                        />
                    </View>
                    
                    <Text style={styles.tripCount}>{item.trips}</Text>
                </View>
                )) : (
                    <View style={{padding: 20, alignItems: 'center'}}>
                        <Text style={{color: '#999', fontStyle: 'italic'}}>No trips recorded yet.</Text>
                    </View>
                )}
            </View>

            {/* GREEN PERCENTAGE */}
            <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Green Commute Percentage</Text>
                <View style={styles.percentageCard}>
                <View style={styles.percentageCircle}>
                    <Text style={styles.percentageText}>{greenPercentage}%</Text>
                </View>
                <View style={styles.percentageInfo}>
                    <Text style={styles.percentageLabel}>All Time</Text>
                    <Text style={styles.percentageDesc}>You made green choices for {greenPercentage}% of your commutes</Text>
                </View>
                </View>
            </View>

            {/* SUSTAINABILITY DASHBOARD */}
            <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Sustainability Dashboard</Text>
                <View style={styles.dashboardCard}>
                <LinearGradient
                    colors={["#3FA73F", "#2D8A2D"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.dashboardGradient}
                >
                    <View style={styles.dashboardRow}>
                    <View style={styles.dashboardItem}>
                        <Ionicons name="leaf" size={20} color="#FFF" />
                        <Text style={styles.dashboardValue}>{overview.co2} kg CO₂</Text>
                        <Text style={styles.dashboardLabel}>Total Savings</Text>
                    </View>
                    <View style={styles.dashboardDivider} />
                    <View style={styles.dashboardItem}>
                        <Ionicons name="cash" size={20} color="#FFF" />
                        <Text style={styles.dashboardValue}>₱{overview.money}</Text>
                        <Text style={styles.dashboardLabel}>Cost Saved</Text>
                    </View>
                    </View>
                </LinearGradient>
                </View>
            </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  menuBtn: {
    marginLeft: 16,
    marginTop: 20, // Adjust for status bar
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
  scrollContent: {
    paddingTop: 100, // Important: Pushes content below header
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 100,
  },

  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#415E66",
    marginBottom: 12,
  },
  overviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  overviewCard: {
    width: "48%",
    backgroundColor: "#FFF",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: "center",
    elevation: 2,
  },
  overviewValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#415E66",
  },
  overviewLabel: {
    fontSize: 11,
    color: "#706E6A",
    marginTop: 4,
  },
  transportRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  modeIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  modeName: {
    width: 60,
    fontSize: 13,
    fontWeight: "600",
    color: "#353531",
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: "#EEE",
    borderRadius: 4,
    marginHorizontal: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  tripCount: {
    width: 30,
    textAlign: "right",
    fontSize: 13,
    fontWeight: "600",
    color: "#415E66",
  },
  percentageCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
  },
  percentageCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#3FA73F",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  percentageText: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFF",
  },
  percentageInfo: {
    flex: 1,
  },
  percentageLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#415E66",
    marginBottom: 4,
  },
  percentageDesc: {
    fontSize: 12,
    color: "#706E6A",
    lineHeight: 18,
  },
  dashboardCard: {
    borderRadius: 12,
    overflow: "hidden",
    elevation: 3,
  },
  dashboardGradient: {
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  dashboardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  dashboardItem: {
    alignItems: "center",
    gap: 8,
  },
  dashboardValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFF",
  },
  dashboardLabel: {
    fontSize: 11,
    color: "#FFF",
    opacity: 0.9,
  },
  dashboardDivider: {
    width: 1,
    height: 40,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
})