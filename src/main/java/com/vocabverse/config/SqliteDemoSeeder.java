package com.vocabverse.config;

import com.vocabverse.collection.entity.CollectionEntity;
import com.vocabverse.collection.entity.CollectionReviewSettingEntity;
import com.vocabverse.collection.entity.CollectionVisibility;
import com.vocabverse.collection.entity.SchedulerType;
import com.vocabverse.collection.repository.CollectionRepository;
import com.vocabverse.collection.repository.CollectionReviewSettingRepository;
import com.vocabverse.user.entity.UserEntity;
import com.vocabverse.user.entity.UserNotificationSettingEntity;
import com.vocabverse.user.entity.UserRole;
import com.vocabverse.user.entity.UserStatus;
import com.vocabverse.user.repository.UserNotificationSettingRepository;
import com.vocabverse.user.repository.UserRepository;
import com.vocabverse.vocabulary.entity.CollectionVocabularyEntity;
import com.vocabverse.vocabulary.entity.VocabularyEntity;
import com.vocabverse.vocabulary.entity.VocabularyExample;
import com.vocabverse.vocabulary.entity.VocabularySource;
import com.vocabverse.vocabulary.repository.CollectionVocabularyRepository;
import com.vocabverse.vocabulary.repository.VocabularyRepository;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class SqliteDemoSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final UserNotificationSettingRepository notificationSettingRepository;
    private final CollectionRepository collectionRepository;
    private final CollectionReviewSettingRepository reviewSettingRepository;
    private final VocabularyRepository vocabularyRepository;
    private final CollectionVocabularyRepository collectionVocabularyRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            return;
        }

        UserEntity demoUser = userRepository.save(UserEntity.builder()
                .email("demo@vocabverse.local")
                .password(passwordEncoder.encode("password123"))
                .fullName("Demo Learner")
                .role(UserRole.USER)
                .status(UserStatus.ACTIVE)
                .currentStreak(3)
                .longestStreak(5)
                .lastStudyDate(LocalDate.now(ZoneOffset.UTC).minusDays(1).toString())
                .build());

        notificationSettingRepository.save(UserNotificationSettingEntity.builder()
                .userId(demoUser.getId())
                .reviewReminders(true)
                .streakReminders(true)
                .roleplayReminders(false)
                .quietHoursStart("22:00")
                .quietHoursEnd("07:00")
                .build());

        CollectionEntity ielts = createCollection(
                demoUser.getId(),
                "IELTS Academic Core",
                "Từ vựng học thuật trọng tâm dùng trong IELTS Writing & Reading.",
                CollectionVisibility.PRIVATE,
                false
        );
        addWords(demoUser.getId(), ielts, List.of(
                word(demoUser.getId(), "resilient", "/rɪˈzɪliənt/", "adjective",
                        "kiên cường, nhanh hồi phục", "able to recover quickly from difficulties",
                        List.of("tough", "adaptable"), List.of("fragile"),
                        "Teams stay resilient under tight deadlines.",
                        "Cả nhóm luôn vững vàng trước áp lực thời hạn."),
                word(demoUser.getId(), "coherent", "/kəʊˈhɪərənt/", "adjective",
                        "mạch lạc, chặt chẽ", "logical and consistent",
                        List.of("logical", "clear"), List.of("incoherent"),
                        "She presented a coherent argument.",
                        "Cô ấy trình bày một lập luận mạch lạc."),
                word(demoUser.getId(), "ubiquitous", "/juːˈbɪkwɪtəs/", "adjective",
                        "phổ biến khắp nơi", "present, appearing, or found everywhere",
                        List.of("omnipresent", "everywhere"), List.of("rare"),
                        "Smartphones have become ubiquitous in modern life.",
                        "Điện thoại thông minh đã trở nên phổ biến khắp nơi."),
                word(demoUser.getId(), "pragmatic", "/præɡˈmætɪk/", "adjective",
                        "thực tế, thực dụng", "dealing with things sensibly and realistically",
                        List.of("practical", "realistic"), List.of("idealistic"),
                        "We took a pragmatic approach to the problem.",
                        "Chúng tôi chọn cách tiếp cận thực tế với vấn đề."),
                word(demoUser.getId(), "mitigate", "/ˈmɪtɪɡeɪt/", "verb",
                        "giảm nhẹ, làm dịu", "make less severe, serious, or painful",
                        List.of("alleviate", "reduce"), List.of("aggravate"),
                        "Trees help mitigate urban heat.",
                        "Cây xanh giúp giảm nhẹ sức nóng đô thị."),
                word(demoUser.getId(), "eloquent", "/ˈeləkwənt/", "adjective",
                        "hùng hồn, lưu loát", "fluent or persuasive in speaking or writing",
                        List.of("articulate", "expressive"), List.of("inarticulate"),
                        "He gave an eloquent speech.",
                        "Anh ấy có một bài phát biểu đầy thuyết phục.")
        ));

        CollectionEntity daily = createCollection(
                demoUser.getId(),
                "Giao tiếp hằng ngày",
                "Các từ vựng thông dụng trong công việc và đời sống.",
                CollectionVisibility.PRIVATE,
                false
        );
        addWords(demoUser.getId(), daily, List.of(
                word(demoUser.getId(), "grateful", "/ˈɡreɪtfl/", "adjective",
                        "biết ơn, cảm kích", "feeling or showing appreciation",
                        List.of("thankful", "appreciative"), List.of("ungrateful"),
                        "I am grateful for your support.",
                        "Tôi rất biết ơn sự hỗ trợ của bạn."),
                word(demoUser.getId(), "schedule", "/ˈskedʒuːl/", "noun",
                        "lịch trình, kế hoạch", "a plan for carrying out a process or procedure",
                        List.of("timetable", "agenda"), List.of(),
                        "Let us check tomorrow's schedule.",
                        "Hãy kiểm tra lịch trình ngày mai nhé."),
                word(demoUser.getId(), "commute", "/kəˈmjuːt/", "verb",
                        "đi lại hằng ngày giữa nhà và nơi làm", "travel regularly between home and work",
                        List.of("travel"), List.of(),
                        "She commutes by bus every morning.",
                        "Cô ấy đi làm bằng xe buýt mỗi sáng."),
                word(demoUser.getId(), "accomplish", "/əˈkɑːmplɪʃ/", "verb",
                        "hoàn thành, đạt được", "achieve or complete successfully",
                        List.of("achieve", "complete"), List.of("fail"),
                        "We accomplished all sprint goals.",
                        "Chúng tôi đã hoàn thành mọi mục tiêu sprint.")
        ));

        CollectionEntity toeic = createCollection(
                null,
                "TOEIC Office Essentials",
                "Từ vựng văn phòng, hợp đồng và thương lượng cơ bản.",
                CollectionVisibility.PUBLIC,
                true
        );
        addWords(null, toeic, List.of(
                word(null, "deadline", "/ˈdedlaɪn/", "noun",
                        "hạn chót", "the latest time by which something should be completed",
                        List.of("due date"), List.of(),
                        "We met the project deadline.",
                        "Chúng tôi đã kịp hạn chót dự án."),
                word(null, "negotiate", "/nɪˈɡəʊʃieɪt/", "verb",
                        "đàm phán, thương lượng", "obtain or bring about by discussion",
                        List.of("bargain", "discuss"), List.of(),
                        "They negotiated a better contract.",
                        "Họ đã thương lượng được một hợp đồng tốt hơn."),
                word(null, "invoice", "/ˈɪnvɔɪs/", "noun",
                        "hóa đơn", "a list of goods sent or services provided with a sum due",
                        List.of("bill", "statement"), List.of(),
                        "Please send the invoice by Friday.",
                        "Vui lòng gửi hóa đơn trước thứ Sáu."),
                word(null, "proposal", "/prəˈpəʊzl/", "noun",
                        "đề xuất, bản chào giá", "a formal plan or suggestion put forward",
                        List.of("plan", "pitch"), List.of(),
                        "The client approved our proposal.",
                        "Khách hàng đã duyệt bản đề xuất của chúng tôi.")
        ));

        CollectionEntity itWords = createCollection(
                null,
                "IT & Software Engineering",
                "Từ vựng chuyên ngành lập trình, triển khai và kiến trúc hệ thống.",
                CollectionVisibility.PUBLIC,
                true
        );
        addWords(null, itWords, List.of(
                word(null, "deploy", "/dɪˈplɔɪ/", "verb",
                        "triển khai lên môi trường chạy", "bring software into effective operation",
                        List.of("release", "roll out"), List.of("rollback"),
                        "We deploy updates every week.",
                        "Chúng tôi triển khai bản cập nhật mỗi tuần."),
                word(null, "latency", "/ˈleɪtənsi/", "noun",
                        "độ trễ phản hồi", "delay before a transfer of data begins",
                        List.of("delay", "lag"), List.of(),
                        "Caching reduces database latency.",
                        "Bộ nhớ đệm giúp giảm độ trễ cơ sở dữ liệu."),
                word(null, "refactor", "/ˌriːˈfæktər/", "verb",
                        "tái cấu trúc mã nguồn", "restructure existing code without changing behavior",
                        List.of("clean up", "restructure"), List.of(),
                        "We refactored the service layer.",
                        "Chúng tôi đã tái cấu trúc tầng service."),
                word(null, "scalable", "/ˈskeɪləbl/", "adjective",
                        "có khả năng mở rộng", "able to be changed in size or scale",
                        List.of("expandable"), List.of(),
                        "Keep the architecture simple and scalable.",
                        "Giữ kiến trúc đơn giản và dễ mở rộng.")
        ));
    }

    private CollectionEntity createCollection(
            String ownerId,
            String title,
            String description,
            CollectionVisibility visibility,
            boolean featured
    ) {
        CollectionEntity col = collectionRepository.save(CollectionEntity.builder()
                .ownerId(ownerId)
                .title(title)
                .description(description)
                .visibility(visibility)
                .featured(featured)
                .totalWords(0)
                .build());
        reviewSettingRepository.save(CollectionReviewSettingEntity.builder()
                .collectionId(col.getId())
                .enabled(true)
                .emailEnabled(false)
                .schedulerType(SchedulerType.SM2)
                .intervals(new ArrayList<>(List.of(1, 3, 7, 14, 30)))
                .reminderTime("09:00")
                .timezone("Asia/Ho_Chi_Minh")
                .fsrsDesiredRetention(0.9)
                .fsrsMaxIntervalDays(365)
                .build());
        return col;
    }

    private void addWords(String ownerId, CollectionEntity collection, List<VocabularyEntity> words) {
        for (VocabularyEntity vocab : words) {
            vocab.setOwnerId(ownerId);
            vocab.setCollectionId(collection.getId());
            VocabularyEntity saved = vocabularyRepository.save(vocab);
            collectionVocabularyRepository.save(CollectionVocabularyEntity.builder()
                    .collectionId(collection.getId())
                    .vocabularyId(saved.getId())
                    .build());
        }
        collection.setTotalWords(words.size());
        collectionRepository.save(collection);
    }

    private VocabularyEntity word(
            String ownerId,
            String term,
            String phonetic,
            String partOfSpeech,
            String meaningVi,
            String meaningEn,
            List<String> synonyms,
            List<String> antonyms,
            String exEn,
            String exVi
    ) {
        return VocabularyEntity.builder()
                .ownerId(ownerId)
                .word(term)
                .normalizedWord(term.toLowerCase())
                .phonetic(phonetic)
                .partOfSpeech(partOfSpeech)
                .meaningVi(meaningVi)
                .meaningEn(meaningEn)
                .synonyms(new ArrayList<>(synonyms))
                .antonyms(new ArrayList<>(antonyms))
                .examples(new ArrayList<>(List.of(new VocabularyExample(exEn, exVi))))
                .source(VocabularySource.MANUAL)
                .build();
    }
}
