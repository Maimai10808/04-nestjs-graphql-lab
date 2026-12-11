import {
  BadRequestException,
  Catch,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import type { GqlExceptionFilter } from "@nestjs/graphql";
import { GraphQLError } from "graphql";
import { EntityNotFoundError, QueryFailedError } from "typeorm";

type ResolverException =
  | BadRequestException
  | NotFoundException
  | EntityNotFoundError
  | QueryFailedError;

@Catch(
  BadRequestException,
  NotFoundException,
  EntityNotFoundError,
  QueryFailedError,
)
export class GraphqlExceptionFilter implements GqlExceptionFilter<
  ResolverException,
  GraphQLError
> {
  private readonly logger = new Logger(GraphqlExceptionFilter.name);

  catch(exception: ResolverException): GraphQLError {
    if (exception instanceof QueryFailedError) {
      const driverError = exception.driverError;
      const sqlState = "code" in driverError ? driverError.code : undefined;

      this.logger.error(
        typeof sqlState === "string"
          ? `PostgreSQL query failed (${sqlState}).`
          : "PostgreSQL query failed.",
      );
      return new GraphQLError("Internal server error.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }

    if (exception instanceof EntityNotFoundError) {
      return new GraphQLError("Resource not found.", {
        extensions: { code: "NOT_FOUND" },
      });
    }

    if (exception instanceof NotFoundException) {
      return new GraphQLError(exception.message, {
        extensions: { code: "NOT_FOUND" },
      });
    }

    const response = exception.getResponse();
    const details =
      typeof response === "object" &&
      "message" in response &&
      Array.isArray(response.message)
        ? response.message.filter(
            (message): message is string => typeof message === "string",
          )
        : undefined;

    return new GraphQLError(
      details ? "Input validation failed." : exception.message,
      { extensions: { code: "BAD_REQUEST", details } },
    );
  }
}
