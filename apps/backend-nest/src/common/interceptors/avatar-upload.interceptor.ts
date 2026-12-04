import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { join } from 'path';

const avatarUploadDir = join(
    process.cwd(),
    'uploads',
    'avatars',
);

mkdirSync(avatarUploadDir, { recursive: true });

export const AvatarUploadInterceptor = FileInterceptor(
    'avatar',
    {
        // Cnf stockage local
        storage: diskStorage({
            destination: avatarUploadDir,

            filename: (_req, file, callback) => {
                const extension =
                    file.mimetype === 'image/png'
                        ? '.png'
                        : '.jpg';

                callback(
                    null,
                    `${randomUUID()}${extension}`,
                );
            },
        }),

        //max 2MB
        limits: {
            fileSize: 2 * 1024 * 1024,
        },

        // Vrf type MIME
        fileFilter: (_req, file, callback) => {
            const allowedTypes = [
                'image/png',
                'image/jpeg',
            ];

            if (!allowedTypes.includes(file.mimetype))
            {
                return callback(
                    new BadRequestException(
                        'Only PNG and JPG images are allowed.',
                    ),
                    false,
                );
            }

            callback(null, true);
        },
    },
);
