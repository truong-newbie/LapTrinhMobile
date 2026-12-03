import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { Button, Text } from '@/components/ui';
import { Chip, Modal, TextArea } from '@/components/common';
import { useApiMutation } from '@/hooks';
import { collectionApi } from '@/api';
import { formResolver, queryKeys, z } from '@/lib';
import { theme } from '@/theme';
import { COLLECTION_VISIBILITY_LABELS, Visibility } from '@/types/enums';
import type { CollectionResponse } from '@/types';

const formSchema = z.object({
  title: z.string().min(1, 'Vui lòng nhập tên bộ sưu tập').max(120),
  description: z.string().max(500).optional(),
  visibility: z.enum(['PRIVATE', 'PUBLIC']),
});

type FormData = z.infer<typeof formSchema>;

export interface CollectionFormModalProps {
  visible: boolean;
  initial?: CollectionResponse;
  onClose: () => void;
  onSaved?: () => void;
}

function getDefaults(initial?: CollectionResponse): FormData {
  return {
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    visibility:
      initial?.visibility === 'PUBLIC' ? Visibility.PUBLIC : Visibility.PRIVATE,
  };
}

export function CollectionFormModal({
  visible,
  initial,
  onClose,
  onSaved,
}: CollectionFormModalProps) {
  const isEdit = Boolean(initial);

  const { control, handleSubmit, reset, formState } = useForm<FormData>({
    resolver: formResolver(formSchema),
    defaultValues: getDefaults(initial),
  });

  useEffect(() => {
    if (visible) {
      reset(getDefaults(initial));
    }
  }, [visible, initial, reset]);

  const save = useApiMutation({
    mutationFn: (vars: FormData) =>
      isEdit && initial
        ? collectionApi.update(initial.id, vars)
        : collectionApi.create(vars),
    invalidate: initial
      ? [queryKeys.collections(), queryKeys.collection(initial.id)]
      : [queryKeys.collections(), queryKeys.userStats()],
    toastSuccess: isEdit ? 'Đã cập nhật bộ sưu tập' : 'Đã tạo bộ sưu tập',
    onSuccess: () => {
      onSaved?.();
      onClose();
    },
  });

  const onSubmit = handleSubmit(values => {
    save.mutate(values);
  });

  return (
    <Modal
      visible={visible}
      onClose={() => {
        if (!save.isPending) {
          onClose();
        }
      }}
      title={isEdit ? 'Sửa bộ sưu tập' : 'Tạo bộ sưu tập'}
    >
      <View style={styles.form}>
        <Controller
          control={control}
          name="title"
          render={({ field, fieldState }) => (
            <TextArea
              label="Tên bộ sưu tập"
              value={field.value}
              onChangeText={field.onChange}
              placeholder="Ví dụ: IELTS cơ bản"
              minHeight={48}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="description"
          render={({ field, fieldState }) => (
            <TextArea
              label="Mô tả (tuỳ chọn)"
              value={field.value ?? ''}
              onChangeText={field.onChange}
              placeholder="Ghi chú ngắn"
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="visibility"
          render={({ field }) => (
            <View style={styles.chipsRow}>
              <Chip
                label={COLLECTION_VISIBILITY_LABELS.PRIVATE}
                selected={field.value === Visibility.PRIVATE}
                onPress={() => field.onChange(Visibility.PRIVATE)}
              />
              <Chip
                label={COLLECTION_VISIBILITY_LABELS.PUBLIC}
                color="primary"
                selected={field.value === Visibility.PUBLIC}
                onPress={() => field.onChange(Visibility.PUBLIC)}
              />
            </View>
          )}
        />

        {save.isError ? (
          <Text variant="small" color="danger">
            {save.error?.message ?? 'Lỗi không xác định'}
          </Text>
        ) : null}

        <View style={styles.actions}>
          <Button
            title="Huỷ"
            variant="secondary"
            onPress={onClose}
            disabled={save.isPending}
          />
          <Button
            title={isEdit ? 'Lưu' : 'Tạo'}
            onPress={onSubmit}
            isLoading={formState.isSubmitting || save.isPending}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: { gap: theme.spacing.md },
  chipsRow: { flexDirection: 'row', gap: theme.spacing.sm },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
});
