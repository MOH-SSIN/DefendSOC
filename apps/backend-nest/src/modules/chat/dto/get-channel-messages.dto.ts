// import { IsOptional, IsInt, Min, Max } from 'class-validator';
// import { Type } from 'class-transformer';

// export class GetMessagesQueryDto {
//   @IsOptional()
//   @Type(() => Number) // Automatically converts the URL string "50" to the number 50
//   @IsInt()
//   @Min(1) // Prevents fetching 0 or negative messages
//   @Max(50) // Prevents a user from fetching 10,000 messages and crashing the server
//   limit?: number;
// }