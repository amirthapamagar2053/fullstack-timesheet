import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('root')
@Controller()
export class AppController {
  @Get()
  @ApiOperation({ summary: 'Service greeting and status' })
  @ApiResponse({ status: 200 })
  hello() {
    return {
      message: 'Hello from the Timesheet Management API',
      status: 'ok',
      docs: '/api/docs',
    };
  }
}
