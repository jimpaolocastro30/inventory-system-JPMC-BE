import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role, RoleDocument } from './schemas/role.schema';
import { RoleName } from '../../enums/role-name.enum';
import { Permission } from '../../enums/permission.enum';

const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  [RoleName.ADMIN]: Object.values(Permission),
  [RoleName.PERSONNEL]: [
    Permission.INVENTORY_READ,
    Permission.STOCK_CREATE,
    Permission.STOCK_READ,
    Permission.PROCUREMENT_CREATE,
    Permission.PROCUREMENT_READ,
    Permission.SUPPLIER_READ,
    Permission.WAREHOUSE_READ,
    Permission.NOTIFICATION_READ,
  ],
  [RoleName.WAREHOUSE_MANAGER]: [
    Permission.INVENTORY_CREATE,
    Permission.INVENTORY_READ,
    Permission.INVENTORY_UPDATE,
    Permission.STOCK_CREATE,
    Permission.STOCK_READ,
    Permission.WAREHOUSE_MANAGE,
    Permission.WAREHOUSE_READ,
    Permission.SUPPLIER_READ,
    Permission.PROCUREMENT_READ,
    Permission.NOTIFICATION_READ,
  ],
  [RoleName.AUDITOR]: [
    Permission.INVENTORY_READ,
    Permission.STOCK_READ,
    Permission.WAREHOUSE_READ,
    Permission.SUPPLIER_READ,
    Permission.PROCUREMENT_READ,
    Permission.REPORT_READ,
    Permission.AUDIT_READ,
  ],
};

@Injectable()
export class RolesService implements OnModuleInit {
  constructor(@InjectModel(Role.name) private roleModel: Model<RoleDocument>) {}

  async onModuleInit() {
    await this.seedRoles();
  }

  async seedRoles() {
    for (const roleName of Object.values(RoleName)) {
      await this.roleModel.updateOne(
        { name: roleName },
        { $set: { permissions: ROLE_PERMISSIONS[roleName] } },
        { upsert: true },
      );
    }
  }

  findAll() {
    return this.roleModel.find().exec();
  }

  findByName(name: string) {
    return this.roleModel.findOne({ name: name.toUpperCase() }).exec();
  }

  findById(id: string) {
    return this.roleModel.findById(id).exec();
  }
}
