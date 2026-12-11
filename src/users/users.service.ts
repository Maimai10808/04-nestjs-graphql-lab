import { Injectable } from "@nestjs/common";

@Injectable()
export class UsersService {
  findAll() {
    return [
      { id: "1", name: "Nina" },
      { id: "2", name: "Drew" },
    ];
  }
}
