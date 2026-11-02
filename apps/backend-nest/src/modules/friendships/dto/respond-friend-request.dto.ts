import { IsString, IsNotEmpty, IsIn } from 'class-validator';

export class RespondFriendRequestDto {
  @IsString()
  @IsNotEmpty()
  senderId: string;

  @IsString()
  @IsNotEmpty()
  receiverId: string;

  // This strictly blocks any string except these two at runtime!
  @IsString()
  @IsIn(['ACCEPTED', 'REJECTED'])
  status: 'ACCEPTED' | 'REJECTED';
}