import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Input, LoadingScreen, Screen, Text } from '@/components/ui';
import { IconButton, SectionHeader } from '@/components/common';
import { useApiMutation, useApiQuery, useToast } from '@/hooks';
import { collectionApi, vocabularyApi } from '@/api';
import { formResolver, queryKeys, z } from '@/lib';
import { theme } from '@/theme';
import type { CollectionStackParamList } from '@/navigation/types';
import type { VocabularyResponse } from '@/types';

type Props = NativeStackScreenProps<CollectionStackParamList, 'AddVocabulary'>;
type Nav = NativeStackNavigationProp<CollectionStackParamList, 'AddVocabulary'>;

const exampleSchema = z.object({
  en: z.string().min(1, 'Câu EN không được trống'),
  vi: z.string().min(1, 'Câu VI không được trống'),
});

const schema = z.object({
  word: z.string().min(1, 'Vui lòng nhập từ'),
  phonetic: z.string().optional(),
  partOfSpeech: z.string().optional(),
  meaningVi: z.string().min(1, 'Vui lòng nhập nghĩa tiếng Việt'),
  meaningEn: z.string().optional(),
  synonymsCsv: z.string().optional(),
  antonymsCsv: z.string().optional(),
  examples: z.array(exampleSchema).optional(),
});

type FormData = z.infer<typeof schema>;

function splitCsv(value?: string): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

const EMPTY: FormData = {
  word: '',
  phonetic: '',
  partOfSpeech: '',
  meaningVi: '',
  meaningEn: '',
  synonymsCsv: '',
  antonymsCsv: '',
  examples: [],
};

export function AddVocabularyScreen({ route }: Props) {
  const { collectionId } = route.params;
  const navigation = useNavigation<Nav>();
  const toast = useToast();

  const invalidateKeys = [
    queryKeys.vocabularies(collectionId),
    queryKeys.collection(collectionId),
    queryKeys.collections(),
    queryKeys.reviewDueCount(),
    queryKeys.reviewToday(),
    queryKeys.userStats(),
  ];

  const collection = useApiQuery({
    key: queryKeys.collection(collectionId),
    queryFn: () => collectionApi.getDetail(collectionId),
  });

  const { control, handleSubmit, reset } = useForm<FormData>({
    resolver: formResolver(schema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    reset(EMPTY);
  }, [collectionId, reset]);

  const { fields, append, remove: removeExample } = useFieldArray({
    control,
    name: 'examples',
  });

  const createAndAdd = useApiMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        word: values.word,
        phonetic: values.phonetic || undefined,
        partOfSpeech: values.partOfSpeech || undefined,
        meaningVi: values.meaningVi,
        meaningEn: values.meaningEn || undefined,
        synonyms: splitCsv(values.synonymsCsv),
        antonyms: splitCsv(values.antonymsCsv),
        examples: (values.examples ?? []).filter(
          e => e.en.trim() && e.vi.trim()
        ),
        collectionIds: [collectionId],
      };
      const created: VocabularyResponse = await vocabularyApi.create(payload);
      return created;
    },
    toastSuccess: 'Đã thêm từ vào bộ sưu tập',
    invalidate: invalidateKeys,
    onSuccess: () => navigation.goBack(),
  });

  const onSubmit = handleSubmit(values => {
    if (!values.word.trim()) {
      toast.error('Vui lòng nhập từ');
      return;
    }
    createAndAdd.mutate(values, {
      onError: () => toast.error('Không thể thêm từ'),
    });
  });

  if (collection.isLoading) {
    return <LoadingScreen />;
  }

  return (
    <Screen scroll>
      <View style={styles.headerRow}>
        <Text variant="h1">Thêm từ vựng</Text>
        <Text variant="caption" color="muted">
          {collection.data?.title ?? 'Bộ sưu tập'}
        </Text>
      </View>

      <Controller
        control={control}
        name="word"
        render={({ field, fieldState }) => (
          <Input
            label="Từ vựng"
            value={field.value}
            onChangeText={field.onChange}
            placeholder="hello"
            autoCapitalize="none"
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="phonetic"
        render={({ field }) => (
          <Input
            label="Phiên âm"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            placeholder="/həˈloʊ/"
          />
        )}
      />
      <Controller
        control={control}
        name="partOfSpeech"
        render={({ field }) => (
          <Input
            label="Loại từ"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            placeholder="noun / verb / adj"
            autoCapitalize="none"
          />
        )}
      />
      <Controller
        control={control}
        name="meaningVi"
        render={({ field, fieldState }) => (
          <Input
            label="Nghĩa tiếng Việt"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="meaningEn"
        render={({ field }) => (
          <Input label="English meaning" value={field.value ?? ''} onChangeText={field.onChange} />
        )}
      />
      <Controller
        control={control}
        name="synonymsCsv"
        render={({ field }) => (
          <Input
            label="Đồng nghĩa"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            autoCapitalize="none"
          />
        )}
      />
      <Controller
        control={control}
        name="antonymsCsv"
        render={({ field }) => (
          <Input
            label="Trái nghĩa"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            autoCapitalize="none"
          />
        )}
      />

      <SectionHeader
        title="Ví dụ"
        action={
          <IconButton name="plus" onPress={() => append({ en: '', vi: '' })} size="sm" />
        }
      />
      {fields.map((f, i) => (
        <Card key={f.id} style={styles.exampleCard}>
          <Controller
            control={control}
            name={`examples.${i}.en`}
            render={({ field, fieldState }) => (
              <Input
                label="EN"
                value={field.value}
                onChangeText={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name={`examples.${i}.vi`}
            render={({ field, fieldState }) => (
              <Input
                label="VI"
                value={field.value}
                onChangeText={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          {fields.length > 1 ? (
            <Button title="Xoá ví dụ" variant="ghost" onPress={() => removeExample(i)} />
          ) : null}
        </Card>
      ))}

      {createAndAdd.isError ? (
        <Text variant="small" color="danger">
          {createAndAdd.error?.message ?? 'Lỗi không xác định'}
        </Text>
      ) : null}

      <View style={styles.bottomActions}>
        <Button title="Thêm" onPress={onSubmit} isLoading={createAndAdd.isPending} fullWidth />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { gap: theme.spacing.xxs, marginTop: theme.spacing.md },
  exampleCard: { padding: theme.spacing.base, gap: theme.spacing.sm },
  bottomActions: { marginTop: theme.spacing.lg, marginBottom: theme.spacing.xl },
});
