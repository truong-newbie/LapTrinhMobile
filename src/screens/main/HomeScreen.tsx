import { useCallback, useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Button, Card, ErrorState, Screen, Text } from '@/components/ui';
import { Chip, Icon, SectionHeader } from '@/components/common';
import { useApiMutation, useApiQuery, useToast } from '@/hooks';
import { collectionApi, reviewApi } from '@/api';
import { formatDate, queryKeys } from '@/lib';
import { COLLECTION_VISIBILITY_LABELS } from '@/types/enums';
import { theme } from '@/theme';
import type {
  CollectionStackParamList,
  MainTabParamList,
  PracticeStackParamList,
} from '@/navigation/types';

type Nav = BottomTabNavigationProp<MainTabParamList, 'Home'>;

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const toast = useToast();

  const recent = useApiQuery({
    key: queryKeys.collections({ q: '', mine: true, page: 0 }),
    queryFn: () => collectionApi.listMine(0, 3),
  });

  const publicList = useApiQuery({
    key: queryKeys.collections({ q: '', mine: false, publicPage: 0 }),
    queryFn: () => collectionApi.listPublic(0, 5),
  });

  const dueCount = useApiQuery({
    key: queryKeys.reviewDueCount(),
    queryFn: () => reviewApi.getDueCount(),
    retry: false,
  });

  useEffect(() => {
    if (recent.isError) console.warn('recent collections load failed');
  }, [recent.isError]);

  const goTo = useCallback(
    <K extends keyof CollectionStackParamList>(
      screen: K,
      params?: CollectionStackParamList[K],
    ) => {
      navigation.navigate('Collections', { screen, params } as never);
    },
    [navigation],
  );

  const goToPractice = useCallback(
    <K extends keyof PracticeStackParamList>(
      screen: K,
      params?: PracticeStackParamList[K],
    ) => {
      navigation.navigate('Practice', { screen, params } as never);
    },
    [navigation],
  );

  const goPractice = useCallback(() => {
    navigation.navigate('Practice', { screen: 'DueToday' } as never);
  }, [navigation]);

  const cloneMut = useApiMutation({
    mutationFn: (collectionId: string) => collectionApi.clonePublic(collectionId),
    toastSuccess: 'Đã sao chép về bộ sưu tập của bạn',
    invalidate: queryKeys.collections(),
    onSuccess: cloned => {
      if (cloned?.id) {
        goTo('CollectionDetail', { collectionId: cloned.id });
      }
    },
    onError: () => toast.error('Không thể sao chép bộ sưu tập'),
  });

  const dueNumber = dueCount.data?.due ?? 0;
  const newNumber = dueCount.data?.newCards ?? 0;
  const hasSomethingDue = dueNumber + newNumber > 0;

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={recent.isFetching || publicList.isFetching}
            onRefresh={() => {
              recent.refetch();
              publicList.refetch();
              dueCount.refetch();
            }}
          />
        }
      >
        <View style={styles.headerBlock}>
          <Text variant="h1">Trang chủ</Text>
          <Text variant="body" color="secondary">
            Hôm nay học gì? Mình gợi ý vài bộ sưu tập nè.
          </Text>
        </View>

        {hasSomethingDue ? (
          <Card onPress={goPractice} style={styles.continueCard}>
            <View style={styles.continueRow}>
              <Icon name="flame" color={theme.colors.primary} size={28} />
              <View style={styles.continueText}>
                <Text variant="bodyMedium">Tiếp tục học hôm nay</Text>
                <Text variant="caption" color="muted">
                  {dueNumber} cần ôn · {newNumber} thẻ mới
                </Text>
              </View>
              <View style={styles.continueCta}>
                <Text variant="smallMedium" color="primary">
                  Bắt đầu →
                </Text>
              </View>
            </View>
          </Card>
        ) : null}

        <SectionHeader
          title="Bộ sưu tập gần đây"
          action={
            <Pressable onPress={() => goTo('Collections')}>
              <Text variant="smallMedium" color="primary">
                Xem tất cả
              </Text>
            </Pressable>
          }
        />
        {recent.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : recent.isError ? (
          <ErrorState
            title="Không tải được bộ sưu tập"
            message={recent.error?.message}
            onRetry={recent.refetch}
          />
        ) : !recent.data || recent.data.items.length === 0 ? (
          <Card onPress={() => goTo('Collections')}>
            <Text variant="bodyMedium">Tạo bộ sưu tập đầu tiên</Text>
            <Text variant="small" color="muted">
              Bắt đầu bằng một bộ sưu tập mới ngay bây giờ.
            </Text>
          </Card>
        ) : (
          <View style={styles.recentList}>
            {recent.data.items.map(c => (
              <Card
                key={c.id}
                onPress={() => goTo('CollectionDetail', { collectionId: c.id })}
                style={styles.recentCard}
              >
                <View style={styles.recentHeader}>
                  <Text variant="bodyMedium">{c.title}</Text>
                  <Chip
                    label={COLLECTION_VISIBILITY_LABELS[c.visibility]}
                    color={c.visibility === 'PUBLIC' ? 'primary' : 'neutral'}
                    variant="outline"
                  />
                </View>
                {c.description ? (
                  <Text variant="caption" color="muted" numberOfLines={2}>
                    {c.description}
                  </Text>
                ) : null}
                <Text variant="caption" color="muted">
                  {c.totalWords} từ · cập nhật {formatDate(c.updatedAt)}
                </Text>
              </Card>
            ))}
          </View>
        )}

        <SectionHeader title="Công cụ" />
        <View style={styles.toolsRow}>
          <Pressable
            style={styles.toolCard}
            onPress={() => goTo('DictionarySearch')}
          >
            <Icon name="search" color={theme.colors.primary} />
            <Text variant="bodyMedium">Tra từ điển</Text>
            <Text variant="caption" color="muted">
              Tìm nhanh nghĩa + ví dụ và lưu vào bộ sưu tập
            </Text>
          </Pressable>
        </View>

        <SectionHeader
          title="Luyện tập"
          description="Hai chế độ học cốt lõi"
        />
        <View style={styles.toolsRow}>
          <Pressable
            style={styles.toolCard}
            onPress={() => goToPractice('DueToday')}
          >
            <Icon name="flame" color={theme.colors.primary} />
            <Text variant="bodyMedium">Ôn tập SM-2</Text>
            <Text variant="caption" color="muted">
              Lật thẻ & lặp lại ngắt quãng
            </Text>
          </Pressable>
          <Pressable
            style={styles.toolCard}
            onPress={() => goToPractice('QuizStart', {})}
          >
            <Icon name="list" color={theme.colors.primary} />
            <Text variant="bodyMedium">Quiz</Text>
            <Text variant="caption" color="muted">
              Trắc nghiệm nhanh
            </Text>
          </Pressable>
        </View>

        <SectionHeader
          title="Bộ sưu tập công khai"
          description="Khám phá từ cộng đồng"
        />
        {publicList.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : publicList.isError ? (
          <ErrorState
            title="Không tải được danh sách"
            message={publicList.error?.message}
            onRetry={publicList.refetch}
          />
        ) : !publicList.data || publicList.data.items.length === 0 ? (
          <Card>
            <Text variant="body" color="muted">
              Hiện chưa có bộ sưu tập công khai nào.
            </Text>
          </Card>
        ) : (
          <View style={styles.publicList}>
            {publicList.data.items.map(c => (
              <Card key={c.id} style={styles.publicCard}>
                <View style={styles.publicRow}>
                  <View style={styles.publicInfo}>
                    <Text variant="bodyMedium">{c.title}</Text>
                    <Text variant="caption" color="muted">
                      {c.totalWords} từ · {formatDate(c.updatedAt)}
                    </Text>
                  </View>
                  <Button
                    title="Sao chép"
                    size="sm"
                    variant="secondary"
                    isLoading={cloneMut.isPending}
                    onPress={() => cloneMut.mutate(c.id)}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.base,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xxxl,
  },
  headerBlock: { gap: theme.spacing.xs, marginTop: theme.spacing.md },
  center: { padding: theme.spacing.lg, alignItems: 'center' },
  recentList: { gap: theme.spacing.sm },
  recentCard: { padding: theme.spacing.md, gap: theme.spacing.xxs },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toolsRow: { flexDirection: 'row', gap: theme.spacing.md },
  continueCard: { padding: theme.spacing.base },
  continueRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  continueText: { flex: 1, gap: theme.spacing.xxs },
  continueCta: { alignItems: 'flex-end' },
  toolCard: {
    flex: 1,
    padding: theme.spacing.base,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bgElevated,
    gap: theme.spacing.xxs,
  },
  publicList: { gap: theme.spacing.sm },
  publicCard: { padding: theme.spacing.md },
  publicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  publicInfo: { flex: 1, gap: theme.spacing.xxs },
});
