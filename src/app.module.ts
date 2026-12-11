import { ApolloDriver, type ApolloDriverConfig } from "@nestjs/apollo";
import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { GraphQLModule } from "@nestjs/graphql";
import { TypeOrmModule } from "@nestjs/typeorm";
import { databaseOptions } from "./database/options.js";
import { GraphqlExceptionFilter } from "./graphql/graphql-exception.filter.js";
import { UsersModule } from "./users/users.module.js";

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: databaseOptions }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      path: "/graphql",
      autoSchemaFile: true,
      fieldResolverEnhancers: ["filters"],
      includeStacktraceInErrorResponses: false,
      formatError: (error) => {
        if (error.extensions?.code !== "INTERNAL_SERVER_ERROR") {
          return error;
        }

        return {
          message: "Internal server error.",
          locations: error.locations,
          path: error.path,
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        };
      },
    }),
    UsersModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: GraphqlExceptionFilter }],
})
export class AppModule {}
