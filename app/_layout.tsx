"use client"
import { Drawer } from "expo-router/drawer"
import { Stack } from "expo-router"
import { ClerkProvider, useAuth, useClerk } from "@clerk/clerk-expo" // <--- Import useClerk
import * as SecureStore from "expo-secure-store"
import { DrawerContentScrollView, DrawerItemList, DrawerItem } from "@react-navigation/drawer"
import { Ionicons } from "@expo/vector-icons"
import { View } from "react-native"
import * as Linking from "expo-linking" // <--- Import Linking

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY

if (!publishableKey) {
  throw new Error("Missing Clerk publishable key")
}

const tokenCache = {
  async getToken(key: string) {
    try {
      const item = await SecureStore.getItemAsync(key)
      return item
    } catch (error) {
      console.error("[v0] SecureStore get token error:", error)
      return null
    }
  },
  async saveToken(key: string, value: string) {
    try {
      await SecureStore.setItemAsync(key, value)
    } catch (error) {
      console.error("[v0] SecureStore save token error:", error)
    }
  },
}

// --- CUSTOM DRAWER CONTENT ---
function CustomDrawerContent(props: any) {
  // 1. Get the signOut method from Clerk
  const { signOut } = useClerk()

  // 2. This is YOUR exact logic from SignOutButton.jsx
  const handleSignOut = async () => {
    try {
      await signOut()
      // Redirect to your desired page
      Linking.openURL(Linking.createURL('/'))
    } catch (err) {
      // See https://clerk.com/docs/custom-flows/error-handling
      console.error(JSON.stringify(err, null, 2))
    }
  }

  return (
    <DrawerContentScrollView {...props}>
      {/* Renders the standard list (Home, Profile, etc.) */}
      <DrawerItemList {...props} />

      {/* A nice divider line */}
      <View style={{ height: 1, backgroundColor: "#E5E5E5", marginVertical: 10, marginHorizontal: 20 }} />

      {/* 3. The Sign Out Button (Styled like the other items) */}
      <DrawerItem
        label="Sign Out"
        icon={({ color, size }) => <Ionicons name="log-out-outline" size={size} color={color} />}
        onPress={handleSignOut} // <--- Calls your logic
      />
    </DrawerContentScrollView>
  )
}

function RootLayoutNav({ isSignedIn }: { isSignedIn: boolean }) {
  if (!isSignedIn) {
    return (
      <Stack>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack>
    )
  }

  return (
    <Drawer
      // Connect our custom drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerActiveTintColor: "#415E66",
        drawerInactiveTintColor: "#333",
      }}
    >
      {/* --- VISIBLE SCREENS --- */}
      <Drawer.Screen 
        name="home" 
        options={{ 
            title: "Home",
            drawerIcon: ({color, size}) => <Ionicons name="home-outline" size={size} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="activity" 
        options={{ 
            title: "Activity Log",
            drawerIcon: ({color, size}) => <Ionicons name="list-outline" size={size} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="analytics" 
        options={{ 
            title: "Analytics",
            drawerIcon: ({color, size}) => <Ionicons name="bar-chart-outline" size={size} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="profile" 
        options={{ 
            title: "Profile",
            drawerIcon: ({color, size}) => <Ionicons name="person-outline" size={size} color={color} /> 
        }} 
      />

      {/* --- HIDDEN SCREENS --- */}
      {/* These screens exist but won't show in the sidebar list */}
      <Drawer.Screen name="active-trip" options={{ drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="post-trip-summary" options={{ drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="dashboard" options={{ drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="name-trip" options={{ drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="trip-detail" options={{ drawerItemStyle: { display: "none" } }} />
      
      {/* System Routes Hidden */}
      <Drawer.Screen name="(auth)" options={{ drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="(root)" options={{ drawerItemStyle: { display: "none" } }} />
      <Drawer.Screen name="page" options={{ drawerItemStyle: { display: "none" } }} />
      
      {/* Ensure index is hidden too, just in case */}
      <Drawer.Screen name="index" options={{ drawerItemStyle: { display: "none" } }} />
    </Drawer>
  )
}

function RootLayoutContent() {
  const { isSignedIn, isLoaded } = useAuth()

  if (!isLoaded) {
    return null
  }

  return <RootLayoutNav isSignedIn={!!isSignedIn} />
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <RootLayoutContent />
    </ClerkProvider>
  )
}