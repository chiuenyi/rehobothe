import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function seed() {
  console.log("Seeding database...");

  // Clear existing data
  await db.lesson.deleteMany();
  await db.course.deleteMany();
  await db.category.deleteMany();

  // Create categories
  const categories = await Promise.all([
    db.category.create({ data: { name: "利河伯DNA", order: 0 } }),
    db.category.create({ data: { name: "心對心", order: 1 } }),
    db.category.create({ data: { name: "頌泉醫治", order: 2 } }),
    db.category.create({ data: { name: "門徒訓練", order: 3 } }),
    db.category.create({ data: { name: "信仰生活", order: 4 } }),
    db.category.create({ data: { name: "小組長專區", order: 5 } }),
  ]);

  console.log(`Created ${categories.length} categories`);

  const [, heartToHeart, fountainHealing, discipleship] = categories;

  // Courses for 心對心 (Heart to Heart)
  const heartCourses = await Promise.all([
    db.course.create({
      data: {
        categoryId: heartToHeart.id,
        name: "心對心 1.0 標題",
        order: 0,
      },
    }),
    db.course.create({
      data: {
        categoryId: heartToHeart.id,
        name: "心對心 2.0 標題",
        order: 1,
      },
    }),
    db.course.create({
      data: {
        categoryId: heartToHeart.id,
        name: "心對心 3.0 內在的轉化與得勝",
        order: 2,
        description: "探索內在轉化與屬靈得勝的深度課程",
      },
    }),
    db.course.create({
      data: {
        categoryId: heartToHeart.id,
        name: "心對心 4.0 標題",
        order: 3,
      },
    }),
  ]);

  console.log(`Created ${heartCourses.length} courses for 心對心`);

  // Lessons for 心對心 3.0
  const course30 = heartCourses[2];
  const lessons30 = await Promise.all([
    db.lesson.create({
      data: { courseId: course30.id, name: "1.心思意念的更新", order: 0 },
    }),
    db.lesson.create({
      data: { courseId: course30.id, name: "2.辨識欺騙與心意更新", order: 1 },
    }),
    db.lesson.create({
      data: { courseId: course30.id, name: "3.羞恥", order: 2 },
    }),
    db.lesson.create({
      data: { courseId: course30.id, name: "4.屬靈爭戰", order: 3 },
    }),
    db.lesson.create({
      data: { courseId: course30.id, name: "5.得勝者", order: 4 },
    }),
  ]);

  console.log(`Created ${lessons30.length} lessons for 心對心 3.0`);

  // Courses for 頌泉醫治 (Fountain Healing)
  const healingCourses = await Promise.all([
    db.course.create({
      data: {
        categoryId: fountainHealing.id,
        name: "頌泉醫治 1.0 基礎醫治",
        order: 0,
        description: "醫治禱告的基本原則與實踐",
      },
    }),
    db.course.create({
      data: {
        categoryId: fountainHealing.id,
        name: "頌泉醫治 2.0 內在醫治",
        order: 1,
        description: "深入探討內在傷痛的醫治方法",
      },
    }),
    db.course.create({
      data: {
        categoryId: fountainHealing.id,
        name: "頌泉醫治 3.0 釋放服事",
        order: 2,
        description: "屬靈捆綁的釋放與自由",
      },
    }),
  ]);

  console.log(`Created ${healingCourses.length} courses for 頌泉醫治`);

  // Courses for 門徒訓練 (Discipleship Training)
  const discipleshipCourses = await Promise.all([
    db.course.create({
      data: {
        categoryId: discipleship.id,
        name: "門徒訓練 1.0 跟隨耶穌",
        order: 0,
        description: "初信者的門徒訓練基礎課程",
      },
    }),
    db.course.create({
      data: {
        categoryId: discipleship.id,
        name: "門徒訓練 2.0 屬靈成長",
        order: 1,
        description: "深化屬靈生命與信仰紮根",
      },
    }),
    db.course.create({
      data: {
        categoryId: discipleship.id,
        name: "門徒訓練 3.0 使徒性差遣",
        order: 2,
        description: "裝備門徒成為使者差遣出去",
      },
    }),
  ]);

  console.log(`Created ${discipleshipCourses.length} courses for 門徒訓練`);

  console.log("Seeding complete!");
  await db.$disconnect();
}

seed().catch((e) => {
  console.error(e);
  db.$disconnect();
  process.exit(1);
});
