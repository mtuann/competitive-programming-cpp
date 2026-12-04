// Brute force for AOJ 0360 Reservation System: check every existing reservation.
#include <iostream>
using namespace std;

int main() {
    int a, b, n;
    cin >> a >> b >> n;
    int ans = 0;
    for (int i = 0; i < n; ++i) {
        int s, f;
        cin >> s >> f;
        if (s < b && a < f) ans = 1;
    }
    cout << ans << '\n';
    return 0;
}
