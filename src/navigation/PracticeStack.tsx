import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  DueTodayScreen,
  HistoryScreen,
  PracticeStatsScreen,
  QuizResultScreen,
  QuizSessionScreen,
  QuizStartScreen,
  ReviewCompleteScreen,
  ReviewSessionScreen,
  RoleplayListScreen,
  RoleplayResultScreen,
  RoleplaySessionScreen,
  ShadowingListScreen,
  ShadowingScreen,
  TypingResultScreen,
  TypingSessionScreen,
  TypingStartScreen,
} from '@/screens/practice';
import { theme } from '@/theme';
import type { PracticeStackParamList } from './types';

const Stack = createNativeStackNavigator<PracticeStackParamList>();

export function PracticeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.bg },
        headerTintColor: theme.colors.textPrimary,
        headerTitleStyle: { color: theme.colors.textPrimary },
      }}
    >
      <Stack.Screen
        name="DueToday"
        component={DueTodayScreen}
        options={{ title: 'Luyện tập' }}
      />
      <Stack.Screen
        name="ReviewSession"
        component={ReviewSessionScreen}
        options={{ title: 'Ôn tập' }}
      />
      <Stack.Screen
        name="ReviewComplete"
        component={ReviewCompleteScreen}
        options={{ title: 'Hoàn thành', headerBackVisible: false, gestureEnabled: false }}
      />
      <Stack.Screen
        name="PracticeStats"
        component={PracticeStatsScreen}
        options={{ title: 'Thống kê' }}
      />
      <Stack.Screen
        name="History"
        component={HistoryScreen}
        options={{ title: 'Lịch sử' }}
      />
      <Stack.Screen
        name="QuizStart"
        component={QuizStartScreen}
        options={{ title: 'Quiz' }}
      />
      <Stack.Screen
        name="QuizSession"
        component={QuizSessionScreen}
        options={{ title: 'Đang làm bài' }}
      />
      <Stack.Screen
        name="QuizResult"
        component={QuizResultScreen}
        options={{ title: 'Kết quả', headerBackVisible: false, gestureEnabled: false }}
      />
      <Stack.Screen
        name="TypingStart"
        component={TypingStartScreen}
        options={{ title: 'Luyện gõ' }}
      />
      <Stack.Screen
        name="TypingSession"
        component={TypingSessionScreen}
        options={{ title: 'Đang gõ' }}
      />
      <Stack.Screen
        name="TypingResult"
        component={TypingResultScreen}
        options={{ title: 'Kết quả', headerBackVisible: false, gestureEnabled: false }}
      />
      <Stack.Screen
        name="ShadowingList"
        component={ShadowingListScreen}
        options={{ title: 'Shadowing' }}
      />
      <Stack.Screen
        name="Shadowing"
        component={ShadowingScreen}
        options={{ title: 'Lesson' }}
      />
      <Stack.Screen
        name="RoleplayList"
        component={RoleplayListScreen}
        options={{ title: 'Roleplay' }}
      />
      <Stack.Screen
        name="RoleplaySession"
        component={RoleplaySessionScreen}
        options={{ title: 'Đang hội thoại' }}
      />
      <Stack.Screen
        name="RoleplayResult"
        component={RoleplayResultScreen}
        options={{ title: 'Kết thúc', headerBackVisible: false, gestureEnabled: false }}
      />
    </Stack.Navigator>
  );
}
