import { SafeAreaView, type ViewProps } from "react-native"
import type React from "react"

interface SafeScreenProps extends ViewProps {
  children: React.ReactNode
  edges?: ("top" | "bottom" | "left" | "right")[]
}

export function SafeScreen({ children, edges = ["top", "bottom"], style, ...props }: SafeScreenProps) {
  return (
    <SafeAreaView style={[{ flex: 1 }, style]} {...props}>
      {children}
    </SafeAreaView>
  )
}
