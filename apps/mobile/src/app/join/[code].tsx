import { useLocalSearchParams } from "expo-router";
import JoinScreen from "@/components/join-screen";

/** Deep link: groupboost://join/CODE (from https://<api>/join/CODE). */
export default function JoinWithCode() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <JoinScreen initialCode={code} />;
}
