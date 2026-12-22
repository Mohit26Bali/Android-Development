import { useEffect, useMemo, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, type Theme } from "../theme";
import Icon, { type IconName } from "./Icon";

export type MenuItem = {
  icon: IconName;
  label: string;
  badge?: number; // a red count, for example the items in the cart
  onPress: () => void;
};

type SideMenuProps = {
  visible: boolean;
  onClose: () => void;
  title: string; // the person's name
  subtitle: string; // for example "Customer"
  items: MenuItem[];
  onLogout: () => void;
};

const PANEL_WIDTH = Math.min(320, Dimensions.get("window").width * 0.82);

// The menu that slides in from the left when the hamburger icon is tapped.
export default function SideMenu({
  visible,
  onClose,
  title,
  subtitle,
  items,
  onLogout,
}: SideMenuProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  // 0 = panel hidden off the left edge, 1 = panel fully in view
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-PANEL_WIDTH, 0],
  });

  // Close the menu first, then do what the item says (for example open a screen)
  function choose(action: () => void) {
    onClose();
    action();
  }

  const initial = title.trim().charAt(0).toUpperCase() || "?";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        {/* Tapping the dark area closes the menu */}
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close menu"
        />

        <Animated.View
          style={[
            styles.panel,
            { width: PANEL_WIDTH, transform: [{ translateX }] },
          ]}
        >
          <View style={[styles.profile, { paddingTop: insets.top + 24 }]}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.role}>{subtitle}</Text>
          </View>

          <ScrollView style={styles.list}>
            {items.map((item) => (
              <Pressable
                key={item.label}
                style={({ pressed }) => [
                  styles.item,
                  pressed && styles.itemPressed,
                ]}
                onPress={() => choose(item.onPress)}
                accessibilityRole="button"
                accessibilityLabel={
                  item.badge ? `${item.label}, ${item.badge}` : item.label
                }
              >
                <View style={styles.itemIcon}>
                  <Icon name={item.icon} size={20} color={theme.primary} />
                </View>

                <Text style={styles.itemLabel}>{item.label}</Text>

                {item.badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {item.badge > 99 ? "99+" : item.badge}
                    </Text>
                  </View>
                ) : (
                  <Icon name="chevronRight" size={20} color={theme.textMuted} />
                )}
              </Pressable>
            ))}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
            <Pressable
              style={styles.logout}
              onPress={() => choose(onLogout)}
              accessibilityLabel="Logout"
            >
              <Icon name="logout" size={18} color={theme.danger} />
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      flexDirection: "row",
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: t.overlay,
    },
    panel: {
      height: "100%",
      backgroundColor: t.surface,
      elevation: 16,
    },
    profile: {
      backgroundColor: t.primary,
      paddingHorizontal: 20,
      paddingBottom: 20,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: "#ffffff",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    avatarText: {
      fontSize: 24,
      fontWeight: "bold",
      color: t.primary,
    },
    name: {
      fontSize: 18,
      fontWeight: "bold",
      color: "#ffffff",
    },
    role: {
      marginTop: 2,
      fontSize: 13,
      color: "#b2dfdb",
    },
    list: {
      flex: 1,
      paddingTop: 8,
    },
    item: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      paddingHorizontal: 16,
    },
    itemPressed: {
      backgroundColor: t.primarySoft,
    },
    itemIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: t.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    itemIconText: {
      fontSize: 19,
    },
    itemLabel: {
      flex: 1,
      marginLeft: 14,
      fontSize: 16,
      fontWeight: "600",
      color: t.text,
    },
    chevron: {
      fontSize: 24,
      color: "#90a4ae",
    },
    badge: {
      minWidth: 24,
      height: 24,
      paddingHorizontal: 7,
      borderRadius: 12,
      backgroundColor: "#d32f2f",
      alignItems: "center",
      justifyContent: "center",
    },
    badgeText: {
      color: "#ffffff",
      fontSize: 12,
      fontWeight: "bold",
    },
    footer: {
      paddingHorizontal: 16,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: t.border,
    },
    logout: {
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: t.danger,
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      alignItems: "center",
    },
    logoutText: {
      color: t.danger,
      fontSize: 16,
      fontWeight: "bold",
    },
  });
