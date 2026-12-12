"""Prepare a dedicated, synthetic Life Link showcase database."""
from datetime import date, timedelta

from backend.app import create_app
from backend.core.database import execute_query, transaction_context
from backend.core.migration import run_migrations
from backend.core.security import hash_password
from backend.modules.donors.services import DonorService
from backend.modules.inventory.services import InventoryService
from backend.modules.lab.services import LabTestingService
from backend.modules.requisitions.services import RequisitionService, AllocationService

GROUPS = ('O-', 'A+', 'B+', 'AB+', 'O+', 'A-', 'B-', 'AB-')
FIRST = 'Maya Arjun Priya Ravi Nila Arun Riya Dev Asha Neil Diya Kiran Tara Ashwin Sara Manu'.split()
LAST = 'Nair Thomas Roy Iyer Joseph Kumar Paul Shah Das Rao George Sen Ali Varma Singh Mathew'.split()
CITIES = ('Kochi', 'Kottayam', 'Kollam', 'Thrissur', 'Kozhikode', 'Alappuzha')
RED_CELLS = 'Packed Red Blood Cells'


def populate():
    donors = DonorService()
    inventory = InventoryService()
    lab = LabTestingService()
    for i in range(256):
        name = f"{FIRST[i % 16]} {LAST[i // 16]}"
        group = GROUPS[(i + i // 16) % 8]
        donor = donors.register_donor(
            name, 20 + i % 39, 'Male' if i % 2 else 'Female', group,
            f'000000{i:04}', email=f'donor{i}@example.invalid',
            city=CITIES[i % len(CITIES)], user_id=2
        )
        if i >= 240:
            continue
        day = (date.today() - timedelta(days=(239 - i) // 10)).isoformat()
        donors.record_health_screening(
            donor['donor_id'], 14, day, '120/80', 65, pulse=74,
            temperature_celsius=36.7, screened_by_user_id=2
        )
        if i >= 224:
            continue
        components = ['Whole Blood'] if i % 5 == 0 else [RED_CELLS, 'Fresh Frozen Plasma']
        result = inventory.intake_donation(
            donor['donor_id'], 1, donation_date=day, derived_components=components, user_id=2
        )
        if i < 208:
            lab.record_lab_test(
                result['donation']['donation_id'], 'Negative', 'Negative', 'Negative',
                'Negative', 'Indeterminate' if i % 31 == 0 else 'Negative',
                group, test_date=day + ' 15:00:00', tested_by_user_id=2
            )

    requests = RequisitionService()
    allocation = AllocationService()
    for i in range(96):
        request = requests.create_request(
            1 + i % 3, GROUPS[i % 8], RED_CELLS, 1,
            ('Low', 'Medium', 'High', 'Critical')[i % 4], user_id=1
        )
        number = request['request_id']
        stage = i % 5
        if stage == 0:
            continue
        if stage == 1:
            requests.triage_request(number, 'reject', 'Duplicate demo order', user_id=2)
            continue
        requests.triage_request(number, 'approve', user_id=2)
        if stage >= 3:
            allocation.allocate_request(number, user_id=2)
        if stage == 4:
            allocation.dispatch_request(number, 'Demo Courier', f'DEMO-{i:04}', user_id=2)


def prepare(accounts_only=False):
    app = create_app('development')
    if not app.config['MYSQL_DB'].endswith('_demo'):
        raise RuntimeError('Use a dedicated database ending in _demo.')
    run_migrations('development')
    with app.app_context(), transaction_context():
        users = execute_query('SELECT id, email FROM users ORDER BY id FOR UPDATE')
        if execute_query("SELECT 1 FROM donors WHERE email='donor0@example.invalid'", fetch='one'):
            print('Demo already populated.')
            return
        roles = ('admin', 'staff', 'hospital')
        if ([u['email'] for u in users] != [f'{role}@lifelink.com' for role in roles]
                or execute_query('SELECT 1 FROM donors LIMIT 1', fetch='one')):
            raise RuntimeError('Expected an empty showcase with only the default users.')
        for role in roles:
            execute_query('UPDATE users SET password=%s WHERE email=%s',
                          (hash_password(role + '123'), role + '@lifelink.com'), fetch='none')
        if not accounts_only:
            populate()


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--accounts-only", action="store_true",
                        help="Prepare an empty database for isolated backend tests.")
    prepare(accounts_only=parser.parse_args().accounts_only)
