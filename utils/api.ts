const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || "https://journibackend.onrender.com/api"

export const apiClient = {
  // --- EXISTING AUTH & TRIPS ---

  async getUserByClerkId(clerkId: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/users/${clerkId}`)
      if (!res.ok) {
        if (res.status === 404) return null
        const errorText = await res.text()
        throw new Error(`Failed to fetch user: ${res.status} ${errorText}`)
      }
      return await res.json()
    } catch (error) {
      console.error("[v0] Error fetching user:", error)
      return null
    }
  },

  async createUser(userData: {
    clerkId: string
    email: string
    firstName?: string
    lastName?: string
  }) {
    try {
      console.log("[v0] Creating user with data:", userData)
      const res = await fetch(`${API_BASE_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      })

      const responseText = await res.text()
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${responseText}`)
      }
      return JSON.parse(responseText)
    } catch (error) {
      console.error("[v0] Error creating user:", error)
      throw error
    }
  },

  async saveTrip(tripData: {
    userId: string
    transportMode: string
    startTime: string
    endTime: string
    durationSeconds: number
    distanceKm: number
    co2SavedKg: number
    caloriesBurned?: number
    moneySaved: number
    coordinates: Array<{
      latitude: number
      longitude: number
      altitude?: number
      accuracy?: number
      timestamp: string
    }>
  }) {
    try {
      const res = await fetch(`${API_BASE_URL}/trips`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tripData),
      })

      if (!res.ok) {
        const errorText = await res.text()
        console.error("[v0] Save Trip FAILED. Status:", res.status)
        console.error("[v0] Server Response:", errorText)
        throw new Error(`Failed to save trip: ${res.status} ${errorText}`)
      }

      return await res.json()
    } catch (error) {
      console.error("[v0] Error saving trip:", error)
      throw error
    }
  },

  // --- UPDATED DEBUGGING HERE ---
  async getTrips(userId: string) {
    const url = `${API_BASE_URL}/trips/${userId}`
    console.log(`[v0] Fetching trips from: ${url}`)

    try {
      const res = await fetch(url)
      
      if (res.status === 404) {
        console.log("[v0] No trips found (404), returning empty list.")
        return []
      }

      if (!res.ok) {
        // EXTRACT THE REAL SERVER ERROR
        const errorText = await res.text()
        console.error(`[v0] API Error ${res.status} at ${url}:`, errorText)
        throw new Error(`Server Error ${res.status}: ${errorText}`)
      }

      return await res.json()
    } catch (error) {
      // Log the full error object so we can see it in the console
      console.error("[v0] CRITICAL Error fetching trips:", error)
      // We return [] so the UI doesn't crash, but check your logs!
      return []
    }
  },

  async updateTrip(tripId: string, isFavorite: boolean, name?: string) {
    try {
      const body: any = { isFavorite }
      if (name) body.name = name

      const res = await fetch(`${API_BASE_URL}/trips/${tripId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const errorText = await res.text()
        console.error("[v0] Update Trip FAILED. Status:", res.status)
        console.error("[v0] Server Response:", errorText)
        throw new Error(`Failed to update trip: ${res.status} ${errorText}`)
      }
      return await res.json()
    } catch (error) {
      console.error("[v0] Error updating trip:", error)
      throw error
    }
  },

  async getTripCoordinates(tripId: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/trips/${tripId}/coordinates`)
      if (!res.ok) {
        const errorText = await res.text()
        throw new Error(`Failed to fetch coordinates: ${res.status} ${errorText}`)
      }
      return await res.json()
    } catch (error) {
      console.error("[v0] Error fetching coordinates:", error)
      throw error
    }
  },

  async getAnalytics(userId: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/trips/${userId}/analytics`)

      if (res.status === 404) {
        return {
          total_distance: 0,
          total_co2_saved: 0,
          total_trips: 0,
          total_time: 0
        }
      }

      if (!res.ok) {
        const errorText = await res.text()
        throw new Error(`Failed to fetch analytics: ${res.status} ${errorText}`)
      }
      
      const data = await res.json()
      return data
    } catch (error) {
      console.error("[v0] Error fetching analytics:", error)
      return {
          total_distance: 0,
          total_co2_saved: 0,
          total_trips: 0,
          total_time: 0
      }
    }
  },

  async getUserProfile(userId: string) {
    const url = `${API_BASE_URL}/users/${userId}`;
    console.log(`[v0] Fetching Profile: ${url}`);
    
    try {
      const res = await fetch(url);
      
      if (!res.ok) {
        const text = await res.text();
        console.warn(`[v0] Fetch failed (${res.status}): ${text}`);
        throw new Error(`Server returned ${res.status}: ${text}`);
      }
      return await res.json();
    } catch (error) {
      console.error("[v0] Network Error:", error);
      throw error;
    }
  },

  async updateProfile(userId: string, data: { name: string }) {
    console.log(`[v0] Updating Profile: ${userId}`, data);
    try {
      const res = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: "PUT",
        headers: { 
            "Content-Type": "application/json",
            "Accept": "application/json"
        },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Update failed: ${res.status} ${text}`);
      }
      return await res.json();
    } catch (error) {
      console.error("[v0] Update Error:", error);
      throw error;
    }
  }
}