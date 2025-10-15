// prisma/seed.js
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {

  if (process.env.RUN_SEED !== 'true') {
  console.log('Skipping seed (set RUN_SEED=true to enable).');
  process.exit(0);
}

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 12);
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: hashedPassword,
      name: 'Admin User',
      role: 'ADMIN'
    }
  });

  // Sample Job Data with Video URLs
  const jobsData = [
    {
      title: 'Senior Full Stack Developer',
      role: 'Full Stack Developer',
      description: 'We are looking for an experienced Full Stack Developer to join our dynamic team. You will be responsible for developing and maintaining web applications using modern technologies.',
      questions: [
        {
          text: 'Tell me about yourself and your experience with full stack development.',
          videoUrl: 'https://www.youtube.com/watch?v=6jShgfJScRc',
          prepSeconds: 30,
          answerSeconds: 120
        },
        {
          text: 'Explain the difference between SQL and NoSQL databases. When would you use each?',
          videoUrl: 'https://www.youtube.com/watch?v=srw4r3htm4U',
          prepSeconds: 20,
          answerSeconds: 90
        },
        {
          text: 'Walk me through how you would design a REST API for a social media application.',
          videoUrl: 'https://www.youtube.com/watch?v=lk1GH8AnqCg',
          prepSeconds: 40,
          answerSeconds: 180
        },
        {
          text: 'What is the difference between authentication and authorization? How would you implement both in a Node.js application?',
          videoUrl: 'https://www.youtube.com/watch?v=8UKl69jNuYw',
          prepSeconds: 25,
          answerSeconds: 150
        },
        {
          text: 'Explain how you would optimize a slow-loading web application.',
          videoUrl: 'https://www.youtube.com/watch?v=R_mzOecKTjk',
          prepSeconds: 30,
          answerSeconds: 120
        }
      ]
    },
    {
      title: 'React Frontend Developer',
      role: 'Frontend Developer',
      description: 'Join our frontend team to build amazing user interfaces with React, TypeScript, and modern CSS frameworks.',
      questions: [
        {
          text: 'What interests you most about frontend development and React?',
          videoUrl: 'https://www.youtube.com/watch?v=sjTxmq68RXU',
          prepSeconds: 20,
          answerSeconds: 90
        },
        {
          text: 'Explain the difference between functional and class components in React.',
          videoUrl: 'https://www.youtube.com/watch?v=zIm_k9j0C50',
          prepSeconds: 15,
          answerSeconds: 100
        },
        {
          text: 'How do you manage state in a large React application? Compare different state management solutions.',
          videoUrl: 'https://www.youtube.com/watch?v=fr-mwiyhZAo',
          prepSeconds: 30,
          answerSeconds: 150
        },
        {
          text: 'What are React Hooks? Explain useState, useEffect, and useContext with examples.',
          videoUrl: 'https://www.youtube.com/watch?v=OVAMb6Kui6A',
          prepSeconds: 25,
          answerSeconds: 140
        },
        {
          text: 'How would you optimize the performance of a React application?',
          videoUrl: 'https://www.youtube.com/watch?v=ZZOvzL9_MjA',
          prepSeconds: 30,
          answerSeconds: 120
        },
        {
          text: 'Explain how you would handle form validation and submission in React.',
          videoUrl: 'https://www.youtube.com/watch?v=LwkVqRRyxGo',
          prepSeconds: 20,
          answerSeconds: 110
        }
      ]
    },
    {
      title: 'Backend Node.js Developer',
      role: 'Backend Developer',
      description: 'We need a skilled backend developer to work on our API services, database optimization, and server-side architecture.',
      questions: [
        {
          text: 'Why did you choose Node.js for backend development? What are its advantages and disadvantages?',
          videoUrl: 'https://www.youtube.com/watch?v=CwUBnhDVKTg',
          prepSeconds: 20,
          answerSeconds: 100
        },
        {
          text: 'Explain the Event Loop in Node.js and how it handles asynchronous operations.',
          videoUrl: 'https://www.youtube.com/watch?v=heQ-k7OzZRQ',
          prepSeconds: 30,
          answerSeconds: 150
        },
        {
          text: 'How would you design a scalable API that can handle 10,000 concurrent requests?',
          videoUrl: 'https://www.youtube.com/watch?v=1qw5ITr3k9E',
          prepSeconds: 45,
          answerSeconds: 180
        },
        {
          text: 'What is middleware in Express.js? Give examples of how you would use it.',
          videoUrl: 'https://www.youtube.com/watch?v=AX05e0VCX2s',
          prepSeconds: 20,
          answerSeconds: 120
        },
        {
          text: 'Explain different types of database relationships and when to use each.',
          videoUrl: 'https://www.youtube.com/watch?v=6jShgfJScRc',
          prepSeconds: 25,
          answerSeconds: 130
        },
        {
          text: 'How do you handle errors and logging in a Node.js application?',
          videoUrl: 'https://www.youtube.com/watch?v=srw4r3htm4U',
          prepSeconds: 20,
          answerSeconds: 110
        }
      ]
    },
    {
      title: 'Python Data Scientist',
      role: 'Data Scientist',
      description: 'Looking for a data scientist to work on machine learning models, data analysis, and statistical modeling projects.',
      questions: [
        {
          text: 'Tell me about your background in data science and your favorite Python libraries.',
          videoUrl: 'https://www.youtube.com/watch?v=lk1GH8AnqCg',
          prepSeconds: 30,
          answerSeconds: 120
        },
        {
          text: 'Explain the difference between supervised and unsupervised learning with examples.',
          videoUrl: 'https://www.youtube.com/watch?v=8UKl69jNuYw',
          prepSeconds: 25,
          answerSeconds: 140
        },
        {
          text: 'How would you handle missing data in a dataset? What are different strategies?',
          videoUrl: 'https://www.youtube.com/watch?v=R_mzOecKTjk',
          prepSeconds: 30,
          answerSeconds: 150
        },
        {
          text: 'Walk me through the process of building and evaluating a machine learning model.',
          videoUrl: 'https://www.youtube.com/watch?v=sjTxmq68RXU',
          prepSeconds: 40,
          answerSeconds: 200
        },
        {
          text: 'What is overfitting and how would you prevent it?',
          videoUrl: 'https://www.youtube.com/watch?v=zIm_k9j0C50',
          prepSeconds: 20,
          answerSeconds: 120
        }
      ]
    },
    {
      title: 'DevOps Engineer',
      role: 'DevOps Engineer', 
      description: 'Seeking a DevOps engineer to manage our cloud infrastructure, CI/CD pipelines, and deployment processes.',
      questions: [
        {
          text: 'What attracted you to DevOps? How do you stay updated with the latest tools and practices?',
          videoUrl: 'https://www.youtube.com/watch?v=fr-mwiyhZAo',
          prepSeconds: 25,
          answerSeconds: 100
        },
        {
          text: 'Explain the difference between containers and virtual machines. When would you use each?',
          videoUrl: 'https://www.youtube.com/watch?v=OVAMb6Kui6A',
          prepSeconds: 30,
          answerSeconds: 150
        },
        {
          text: 'How would you design a CI/CD pipeline for a web application?',
          videoUrl: 'https://www.youtube.com/watch?v=ZZOvzL9_MjA',
          prepSeconds: 40,
          answerSeconds: 180
        },
        {
          text: 'What is Infrastructure as Code? How have you implemented it in previous projects?',
          videoUrl: 'https://www.youtube.com/watch?v=LwkVqRRyxGo',
          prepSeconds: 25,
          answerSeconds: 140
        },
        {
          text: 'How do you monitor and troubleshoot applications in production?',
          videoUrl: 'https://www.youtube.com/watch?v=CwUBnhDVKTg',
          prepSeconds: 30,
          answerSeconds: 160
        },
        {
          text: 'Explain different deployment strategies (blue-green, canary, rolling) and their trade-offs.',
          videoUrl: 'https://www.youtube.com/watch?v=heQ-k7OzZRQ',
          prepSeconds: 35,
          answerSeconds: 170
        }
      ]
    },
    {
      title: 'Mobile App Developer',
      role: 'Mobile Developer',
      description: 'Join our mobile team to develop cross-platform applications using React Native and native iOS/Android technologies.',
      questions: [
        {
          text: 'What mobile development frameworks have you worked with? What are their pros and cons?',
          videoUrl: 'https://www.youtube.com/watch?v=1qw5ITr3k9E',
          prepSeconds: 30,
          answerSeconds: 130
        },
        {
          text: 'Explain the difference between native and cross-platform mobile development.',
          videoUrl: 'https://www.youtube.com/watch?v=AX05e0VCX2s',
          prepSeconds: 25,
          answerSeconds: 120
        },
        {
          text: 'How do you handle different screen sizes and device orientations in mobile apps?',
          videoUrl: 'https://www.youtube.com/watch?v=6jShgfJScRc',
          prepSeconds: 20,
          answerSeconds: 110
        },
        {
          text: 'What are the key considerations for mobile app performance optimization?',
          videoUrl: 'https://www.youtube.com/watch?v=srw4r3htm4U',
          prepSeconds: 30,
          answerSeconds: 140
        },
        {
          text: 'How would you implement offline functionality in a mobile application?',
          videoUrl: 'https://www.youtube.com/watch?v=lk1GH8AnqCg',
          prepSeconds: 35,
          answerSeconds: 160
        }
      ]
    }
  ];

  // Create jobs with questions including video URLs
  for (const jobData of jobsData) {
    const existingJob = await prisma.job.findFirst({
      where: { 
        title: jobData.title,
        createdBy: adminUser.id 
      }
    });

    if (!existingJob) {
      await prisma.job.create({
        data: {
          title: jobData.title,
          role: jobData.role,
          description: jobData.description,
          createdBy: adminUser.id,
          questions: {
            create: jobData.questions.map((question, index) => ({
              text: question.text,
              videoUrl: question.videoUrl, // Now includes video URLs
              prepSeconds: question.prepSeconds,
              answerSeconds: question.answerSeconds,
              questionOrder: index
            }))
          }
        }
      });

      console.log(`✅ Created job: ${jobData.title}`);
    } else {
      console.log(`⚠️  Job already exists: ${jobData.title}`);
    }
  }

  console.log('\n🎉 Seed data completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`👤 Admin User: admin@example.com (password: admin123)`);
  console.log(`💼 Jobs Created: ${jobsData.length} different roles`);
  console.log(`❓ Total Questions: ${jobsData.reduce((total, job) => total + job.questions.length, 0)}`);
  console.log(`🎥 All questions include video examples!`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

