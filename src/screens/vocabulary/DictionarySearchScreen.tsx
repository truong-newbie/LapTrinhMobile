import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, EmptyState, ErrorState, Input, Screen, Text } from '@/components/ui';
import { Chip, AudioControls, SearchBar } from '@/components/common';
import { useApiMutation, useApiQuery, useDebounce } from '@/hooks';
import { collectionApi, dictionaryApi, vocabularyApi } from '@/api';
import type { DictionaryWordResponse } from '@/api/dictionary.api';
import { queryKeys } from '@/lib';
import { theme } from '@/theme';
import type { CollectionStackParamList, MainTabParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<CollectionStackParamList, 'DictionarySearch'>;
type Nav = NativeStackNavigationProp<CollectionStackParamList>;

export function DictionarySearchScreen({ route }: Props) {
  const navigation = useNavigation<Nav>();
  const collectionId = route.params?.collectionId;

  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState<DictionaryWordResponse | null>(null);
  const [meaningViDraft, setMeaningViDraft] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(
    collectionId ?? null,
  );
  const debounced = useDebounce(search.trim().toLowerCase(), 350);

  const myCollections = useApiQuery({
    key: queryKeys.collections({ mine: true, picker: 'dictionary' }),
    queryFn: () => collectionApi.listMine(0, 50),
    enabled: !collectionId,
  });

  useEffect(() => {
    if (!collectionId && !selectedCollectionId && myCollections.data?.items.length) {
      setSelectedCollectionId(myCollections.data.items[0].id);
    }
  }, [collectionId, selectedCollectionId, myCollections.data]);

  const lookup = useApiQuery({
    key: ['dictionary', debounced],
    queryFn: () => dictionaryApi.search(debounced),
    enabled: debounced.length >= 2,
    retry: false,
  });

  useEffect(() => {
    if (lookup.data && debounced) {
      setPreview(lookup.data);
      setMeaningViDraft(lookup.data.meaningVi ?? '');
    }
  }, [lookup.data, debounced]);

  const targetCollectionId = collectionId ?? selectedCollectionId ?? undefined;

  const importWord = useApiMutation({
    mutationFn: async (word: DictionaryWordResponse) => {
      const meaningVi =
        meaningViDraft.trim() || word.meaningVi || word.meaningEn || word.word;
      return vocabularyApi.create({
        word: word.word,
        phonetic: word.phonetic ?? undefined,
        partOfSpeech: word.partOfSpeech ?? undefined,
        meaningVi,
        meaningEn: word.meaningEn ?? undefined,
        synonyms: word.synonyms ?? [],
        antonyms: word.antonyms ?? [],
        examples: word.examples ?? [],
        collectionIds: targetCollectionId ? [targetCollectionId] : undefined,
      });
    },
    toastSuccess: targetCollectionId ? 'Đã lưu vào bộ sưu tập' : 'Đã lưu từ vựng',
    invalidate: [
      ...(targetCollectionId
        ? [
            queryKeys.vocabularies(targetCollectionId),
            queryKeys.collection(targetCollectionId),
          ]
        : []),
      queryKeys.collections(),
      queryKeys.reviewDueCount(),
      queryKeys.reviewToday(),
      queryKeys.userStats(),
    ],
  });

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <SearchBar
          value={search}
          onChangeText={text => {
            setSearch(text);
            if (text.trim() === '') setPreview(null);
          }}
          placeholder="Tra từ điển (Anh)"
          onSubmit={() => {
            if (search.trim().length >= 2) lookup.refetch();
          }}
          autoFocus
        />
        {lookup.isFetching ? (
          <ActivityIndicator color={theme.colors.primary} style={styles.spinner} />
        ) : null}
      </View>

      {lookup.isError ? (
        <View style={styles.center}>
          <ErrorState
            title="Không tìm thấy từ"
            message="Thử lại với từ khác, hoặc thêm từ thủ công trong bộ sưu tập."
            onRetry={lookup.refetch}
          />
        </View>
      ) : preview ? (
        <FlatList
          data={preview.examples ?? []}
          keyExtractor={(_, i) => `ex-${i}`}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View>
              <View style={styles.previewHeader}>
                <Text variant="display">{preview.word}</Text>
                {preview.phonetic ? (
                  <Text variant="body" color="secondary">
                    {preview.phonetic}
                  </Text>
                ) : null}
                {preview.audioUrl ? (
                  <AudioControls source={preview.audioUrl} label="Phát âm" />
                ) : null}
                <View style={styles.chipsRow}>
                  {preview.partOfSpeech ? (
                    <Chip label={preview.partOfSpeech} variant="outline" />
                  ) : null}
                </View>
                {preview.meaningVi ? (
                  <View style={styles.gap}>
                    <Text variant="overline" color="muted">
                      Nghĩa tiếng Việt
                    </Text>
                    <Text variant="bodyMedium">{preview.meaningVi}</Text>
                  </View>
                ) : null}
                {preview.meaningEn ? (
                  <View style={styles.gap}>
                    <Text variant="overline" color="muted">
                      English meaning
                    </Text>
                    <Text variant="bodyMedium">{preview.meaningEn}</Text>
                  </View>
                ) : null}
                {(preview.synonyms ?? []).length > 0 ? (
                  <View style={styles.gap}>
                    <Text variant="overline" color="muted">
                      Đồng nghĩa
                    </Text>
                    <Text variant="bodyMedium">{(preview.synonyms ?? []).join(', ')}</Text>
                  </View>
                ) : null}
                {(preview.antonyms ?? []).length > 0 ? (
                  <View style={styles.gap}>
                    <Text variant="overline" color="muted">
                      Trái nghĩa
                    </Text>
                    <Text variant="bodyMedium">{(preview.antonyms ?? []).join(', ')}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.saveBox}>
                <Input
                  label="Nghĩa tiếng Việt khi lưu"
                  value={meaningViDraft}
                  onChangeText={setMeaningViDraft}
                  placeholder="Nhập nghĩa tiếng Việt (tuỳ chọn)"
                />
                {!collectionId ? (
                  <View style={styles.gap}>
                    <Text variant="overline" color="muted">
                      Lưu vào bộ sưu tập
                    </Text>
                    {myCollections.data && myCollections.data.items.length > 0 ? (
                      <View style={styles.chipsRow}>
                        {myCollections.data.items.map(c => (
                          <Chip
                            key={c.id}
                            label={c.title}
                            selected={selectedCollectionId === c.id}
                            onPress={() => setSelectedCollectionId(c.id)}
                          />
                        ))}
                      </View>
                    ) : (
                      <Button
                        title="Tạo bộ sưu tập trước"
                        variant="secondary"
                        size="sm"
                        onPress={() =>
                          navigation
                            .getParent<BottomTabNavigationProp<MainTabParamList>>()
                            ?.navigate('Collections', { screen: 'Collections' })
                        }
                      />
                    )}
                  </View>
                ) : null}
              </View>

              <View style={styles.previewActions}>
                <Button
                  title={targetCollectionId ? 'Lưu vào bộ sưu tập' : 'Lưu từ'}
                  onPress={() => importWord.mutate(preview)}
                  isLoading={importWord.isPending}
                />
                <Button
                  title="Đóng"
                  variant="ghost"
                  onPress={() => navigation.goBack()}
                />
              </View>
              <Text variant="overline" color="muted" style={styles.examplesHeader}>
                Ví dụ
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Card style={styles.exampleCard}>
              <Text variant="bodyMedium">{item.en}</Text>
              <Text variant="small" color="secondary">
                {item.vi}
              </Text>
            </Card>
          )}
          ListEmptyComponent={
            <Text variant="small" color="muted" style={styles.empty}>
              Từ điển không có câu ví dụ cho từ này.
            </Text>
          }
        />
      ) : debounced.length === 0 ? (
        <View style={styles.center}>
          <Text variant="body" color="muted" align="center">
            Nhập từ tiếng Anh để tra cứu.
          </Text>
        </View>
      ) : lookup.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : (
        <View style={styles.center}>
          <EmptyState title="Chưa có kết quả" message="Bấm Enter để tìm." />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: theme.spacing.base },
  spinner: { position: 'absolute', right: theme.spacing.lg, top: theme.spacing.lg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  listContent: { padding: theme.spacing.base, paddingBottom: theme.spacing.xxxl },
  previewHeader: { gap: theme.spacing.xs },
  saveBox: { gap: theme.spacing.sm, marginTop: theme.spacing.md },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginVertical: theme.spacing.xs },
  previewActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  examplesHeader: { marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
  exampleCard: { padding: theme.spacing.md, marginBottom: theme.spacing.sm },
  empty: { textAlign: 'center', marginTop: theme.spacing.lg },
  gap: { gap: theme.spacing.xxs },
});
