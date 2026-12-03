import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, EmptyState, ErrorState, Screen, Text } from '@/components/ui';
import { Chip, Icon, IconButton, SearchBar } from '@/components/common';
import { useApiMutation, useDebounce, useInfinitePagination, useToast } from '@/hooks';
import { collectionApi } from '@/api';
import { COLLECTION_VISIBILITY_LABELS } from '@/types/enums';
import { formatDate, queryKeys } from '@/lib';
import { theme } from '@/theme';
import type { CollectionStackParamList } from '@/navigation/types';
import type { CollectionResponse, PageResponse } from '@/types';
import { CollectionFormModal } from './CollectionFormModal';

type Nav = NativeStackNavigationProp<CollectionStackParamList, 'Collections'>;

function CollectionRow({
  item,
  onPress,
  onEdit,
  onDelete,
}: {
  item: CollectionResponse;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <View style={styles.rowBody}>
        <Text variant="bodyMedium" numberOfLines={1}>
          {item.title}
        </Text>
        {item.description ? (
          <Text variant="caption" color="muted" numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        <View style={styles.rowMeta}>
          <Chip
            label={COLLECTION_VISIBILITY_LABELS[item.visibility]}
            color={item.visibility === 'PUBLIC' ? 'primary' : 'neutral'}
            variant="outline"
          />
          <Text variant="caption" color="muted">
            {item.totalWords} từ · {formatDate(item.updatedAt)}
          </Text>
        </View>
      </View>
      <View style={styles.rowActions}>
        <IconButton name="pencil" onPress={onEdit} size="sm" />
        <IconButton name="trash" onPress={onDelete} size="sm" />
      </View>
    </Pressable>
  );
}

export function CollectionsScreen() {
  const navigation = useNavigation<Nav>();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [editing, setEditing] = useState<CollectionResponse | null>(null);
  const [creating, setCreating] = useState(false);

  const queryKey = useMemo(
    () => queryKeys.collections({ q: debouncedSearch, mine: true }),
    [debouncedSearch]
  );

  const {
    items,
    isLoading,
    isError,
    error,
    hasMore,
    fetchMore,
    isFetching,
    refetch,
  } = useInfinitePagination<CollectionResponse>({
    queryKey,
    fetchPage: page =>
      collectionApi.list(
        page,
        20,
        debouncedSearch.trim() || undefined,
      ) as unknown as Promise<PageResponse<CollectionResponse>>,
  });

  const remove = useApiMutation({
    mutationFn: (id: string) => collectionApi.remove(id),
    toastSuccess: 'Đã xoá bộ sưu tập',
    invalidate: [
      queryKeys.collections(),
      queryKeys.reviewDueCount(),
      queryKeys.reviewToday(),
      queryKeys.userStats(),
    ],
  });

  const onDelete = useCallback(
    (item: CollectionResponse) => {
      Alert.alert(
        'Xoá bộ sưu tập?',
        `Bạn có chắc muốn xoá "${item.title}"?`,
        [
          { text: 'Huỷ', style: 'cancel' },
          {
            text: 'Xoá',
            style: 'destructive',
            onPress: () =>
              remove.mutate(item.id, {
                onSuccess: () => refetch(),
                onError: () => toast.error('Không thể xoá bộ sưu tập'),
              }),
          },
        ],
      );
    },
    [remove, refetch, toast],
  );

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm bộ sưu tập..."
        />
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : isError ? (
        <ErrorState
          title="Không tải được danh sách"
          message={error?.message}
          onRetry={refetch}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Chưa có bộ sưu tập"
          message="Tạo bộ sưu tập đầu tiên để bắt đầu học."
          actionLabel="Tạo ngay"
          onAction={() => setCreating(true)}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <CollectionRow
              item={item}
              onPress={() =>
                navigation.navigate('CollectionDetail', {
                  collectionId: item.id,
                })
              }
              onEdit={() => setEditing(item)}
              onDelete={() => onDelete(item)}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListFooterComponent={
            hasMore ? (
              <View style={styles.footer}>
                <Button
                  title="Tải thêm"
                  variant="ghost"
                  onPress={fetchMore}
                  isLoading={isFetching}
                />
              </View>
            ) : null
          }
          onRefresh={refetch}
          refreshing={isFetching && !isLoading}
        />
      )}

      <Pressable
        accessibilityLabel="Tạo bộ sưu tập"
        onPress={() => setCreating(true)}
        style={styles.fab}
      >
        <Icon name="plus" size={22} color={theme.colors.textInverse} />
      </Pressable>

      <CollectionFormModal
        visible={creating}
        onClose={() => setCreating(false)}
        onSaved={() => refetch()}
      />
      <CollectionFormModal
        visible={editing != null}
        initial={editing ?? undefined}
        onClose={() => setEditing(null)}
        onSaved={() => refetch()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: theme.spacing.base },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: theme.spacing.base, paddingBottom: theme.spacing.xxxl * 2 },
  row: {
    flexDirection: 'row',
    backgroundColor: theme.colors.bgElevated,
    padding: theme.spacing.base,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  rowBody: { flex: 1, gap: theme.spacing.xs },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
    flexWrap: 'wrap',
  },
  rowActions: { alignItems: 'center', justifyContent: 'center' },
  sep: { height: theme.spacing.sm },
  footer: { padding: theme.spacing.md, alignItems: 'center' },
  fab: {
    position: 'absolute',
    right: theme.spacing.lg,
    bottom: theme.spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.md,
  },
});
