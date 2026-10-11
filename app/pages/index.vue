<script setup lang="ts">
useHead({ title: 'Huấn luyện thu tín hiệu báo Morse' })
</script>

<template>
  <div class="flex flex-col gap-6">
    <HomeHero />
    <HomeResume />
    <HomeFeatureGrid />
    <section class="flex max-w-[70ch] flex-col gap-3">
      <h2 class="text-lg font-semibold tracking-tight">Về phần mềm</h2>
      <p>
        Phần mềm gốc do Bộ môn Nghiệp vụ – Khoa Vô tuyến điện – Trường Sĩ quan Chỉ huy Kỹ thuật Thông tin xây dựng, chủ đề tài Trung tá, Tiến sĩ Nguyễn Tùng Hưng.
        Mục đích là để học viên tự học thu tín hiệu báo Morse trên máy tính, tự kiểm tra chất lượng và tổ chức thi trên mạng máy tính.
      </p>
      <p class="text-sm text-muted-foreground">
        Bản web này dựng lại các chức năng của phần mềm gốc (tốc độ, Farnsworth, Koch, tự kiểm tra, thi, đọc bản điện bằng giọng nói, ghi MP3). Giọng đọc và nhiễu thực tế dùng lại từ chính các tệp âm thanh của phần mềm.
      </p>
    </section>
  </div>
</template>
