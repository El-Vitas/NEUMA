import { IsBoolean } from 'class-validator';

export class SetReviewNoticesDto {
  @IsBoolean()
  enabled!: boolean;
}
