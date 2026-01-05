"use client"

import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, ScrollView } from "react-native"
import MapView, { Marker, Polyline } from "react-native-maps"
import { useRoute, useNavigation } from "@react-navigation/native"
import { useEffect, useState, useRef } from "react"
import { Ionicons } from "@expo/vector-icons"
import { apiClient } from "../utils/api"
import { SafeScreen } from "../components/safe-screen"

export default function TripDetail() {
  const route = useRoute()
  const navigation = useNavigation()
  
  // Get the trip object passed from Dashboard
  const { trip } = route.params || {}

  const [coordinates, setCoordinates] = useState([])
  const [loading, setLoading] = useState(true)
  const mapRef = useRef(null)

  useEffect(() => {
    if (!trip?.id) return

    const fetchRoute = async () => {
      try {
        const data = await apiClient.getTripCoordinates(trip.id)
        console.log("[v0] Coordinates for Trip", trip.id, ":", data)
        const coords = data.coordinates || data || []
        
        const validCoords = coords.map(c => ({
            latitude: Number(c.latitude),
            longitude: Number(c.longitude)
        }))

        setCoordinates(validCoords)

        if (mapRef.current && validCoords.length > 0) {
          setTimeout(() => {
            mapRef.current.fitToCoordinates(validCoords, {
              edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
              animated: true,
            })
          }, 500)
        }
      } catch (error) {
        console.error("Error loading route:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchRoute()
  }, [trip?.id])

  const formatDate = (dateString) => {
    if (!dateString) return ""
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours > 0 ? hours + "h " : ""}${mins}m`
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

  // Calculate speed (km/h) if not present
  const speed = trip?.duration_minutes > 0 
    ? (Number(trip.distance) / (trip.duration_minutes / 60)).toFixed(1) 
    : "0.0"

  // Mock Money Calculation (replace with real logic if available)
  const moneySaved = (Number(trip?.distance || 0) * 10).toFixed(2)

  if (!trip) {
      return (
          <SafeScreen>
              <View style={styles.center}>
                  <Text>Trip details not found.</Text>
                  <TouchableOpacity onPress={() => navigation.goBack()} style={{marginTop: 20}}>
                      <Text style={{color: 'blue'}}>Go Back</Text>
                  </TouchableOpacity>
              </View>
          </SafeScreen>
      )
  }

  return (
    <View style={styles.container}>
      {/* MAP SECTION (Top 40%) */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude: Number(trip.start_latitude) || 0,
            longitude: Number(trip.start_longitude) || 0,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {trip.start_latitude && (
            <Marker
              coordinate={{
                latitude: Number(trip.start_latitude),
                longitude: Number(trip.start_longitude),
              }}
              title="Start"
              pinColor="#3FA73F"
            />
          )}

          {trip.end_latitude && (
             <Marker
             coordinate={{
               latitude: Number(trip.end_latitude),
               longitude: Number(trip.end_longitude),
             }}
             title="End"
             pinColor="#DC2626"
           />
          )}

          {coordinates.length > 0 && (
            <Polyline
              coordinates={coordinates}
              strokeColor="#0084FF"
              strokeWidth={4}
            />
          )}
        </MapView>
        
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* DETAILS SCROLL VIEW (Bottom 60%) */}
      <ScrollView style={styles.detailsContainer} contentContainerStyle={{paddingBottom: 40}}>
        
        {/* HEADER */}
        <View style={styles.header}>
            <View>
                <Text style={styles.title}>{trip.name || `${trip.transport_mode} Trip`}</Text>
                <Text style={styles.date}>{formatDate(trip.created_at)}</Text>
            </View>
            <View style={styles.modeBadge}>
                <Ionicons name={getTransportIcon(trip.transport_mode)} size={24} color="#3FA73F" />
            </View>
        </View>

        <View style={styles.divider} />

        {/* STATS GRID */}
        <View style={styles.statsGrid}>
            <View style={styles.gridCard}>
                <Text style={styles.gridLabel}>Time</Text>
                <Text style={styles.gridValue}>{formatTime(trip.duration_minutes || 0)}</Text>
            </View>
            <View style={styles.gridCard}>
                <Text style={styles.gridLabel}>Distance</Text>
                <Text style={styles.gridValue}>{Number(trip.distance || 0).toFixed(2)} km</Text>
            </View>
            <View style={styles.gridCard}>
                <Text style={styles.gridLabel}>Speed</Text>
                <Text style={styles.gridValue}>{speed} km/h</Text>
            </View>
            <View style={styles.gridCard}>
                <Text style={styles.gridLabel}>CO₂ Saved</Text>
                <Text style={[styles.gridValue, {color: '#3FA73F'}]}>{Number(trip.co2_saved || 0).toFixed(2)} kg</Text>
            </View>
        </View>

        {/* SUSTAINABILITY IMPACT */}
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>🌱 Sustainability Impact</Text>
            <View style={styles.card}>
                <View style={styles.impactRow}>
                    <Ionicons name="leaf" size={20} color="#3FA73F" />
                    <Text style={styles.impactText}>
                        This {trip.transport_mode.toLowerCase()} trip saved {Number(trip.co2_saved || 0).toFixed(2)} kg CO₂ vs driving.
                    </Text>
                </View>
            </View>
            <View style={styles.card}>
                <View style={styles.impactRow}>
                    <Ionicons name="cash-outline" size={20} color="#3FA73F" />
                    <Text style={styles.impactText}>
                        You saved approx. ₱{moneySaved} by not driving.
                    </Text>
                </View>
            </View>
        </View>

        {/* AI INSIGHTS */}
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>💡 AI Insights</Text>
            <View style={styles.card}>
                <Text style={styles.insightText}>
                    Great job! Consistent trips like this improve your cardiovascular health and reduce your carbon footprint significantly over time.
                </Text>
            </View>
        </View>

        {loading && (
             <View style={{marginTop: 20, marginBottom: 20}}>
                 <ActivityIndicator size="small" color="#415E66" />
                 <Text style={{textAlign: 'center', color: '#999', fontSize: 12}}>Loading route data...</Text>
             </View>
        )}

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  center: {
      flex: 1, 
      justifyContent: 'center', 
      alignItems: 'center'
  },
  mapContainer: {
    height: "40%",
    width: "100%",
    backgroundColor: '#E0E0E0',
  },
  map: {
    flex: 1,
  },
  backBtn: {
    position: "absolute",
    left: 20,
    top: 50,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    zIndex: 20,
  },
  detailsContainer: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -25, // Overlap the map slightly
    paddingTop: 30,
    paddingHorizontal: 20,
  },
  header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 15,
  },
  title: {
      fontSize: 24,
      fontWeight: '700',
      color: '#415E66',
  },
  date: {
      fontSize: 14,
      color: '#82BCCC',
      marginTop: 4,
  },
  modeBadge: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: '#E8F5E9',
      justifyContent: 'center',
      alignItems: 'center',
  },
  divider: {
      height: 1,
      backgroundColor: '#E0E0E0',
      marginBottom: 20,
  },
  statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 24,
  },
  gridCard: {
      width: '48%',
      backgroundColor: '#FFF',
      padding: 16,
      borderRadius: 16,
      alignItems: 'center',
      elevation: 2,
      shadowColor: '#000',
      shadowOpacity: 0.05,
      shadowOffset: { width: 0, height: 2 },
  },
  gridLabel: {
      fontSize: 12,
      color: '#9CA3AF',
      marginBottom: 6,
      fontWeight: '600',
      textTransform: 'uppercase',
  },
  gridValue: {
      fontSize: 18,
      fontWeight: '700',
      color: '#374151',
  },
  section: {
      marginBottom: 24,
  },
  sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: '#415E66',
      marginBottom: 12,
  },
  card: {
      backgroundColor: '#FFF',
      borderRadius: 12,
      padding: 16,
      marginBottom: 10,
      elevation: 2,
  },
  impactRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
  },
  impactText: {
      flex: 1,
      fontSize: 14,
      color: '#353531',
      lineHeight: 20,
  },
  insightText: {
      fontSize: 14,
      color: '#353531',
      lineHeight: 22,
      fontStyle: 'italic',
  }
})