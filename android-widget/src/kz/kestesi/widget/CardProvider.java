package kz.kestesi.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

/** Общий провайдер карточек; четыре наследника отличаются только размером по умолчанию. */
public abstract class CardProvider extends AppWidgetProvider {

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Cards.updateAll(c); }

    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { Cards.updateAll(c); }

    @Override public void onDeleted(Context c, int[] ids) { for (int id : ids) Cards.forget(c, id); }

    @Override public void onDisabled(Context c) { Cards.updateAll(c); }

    @Override
    public void onReceive(final Context c, final Intent intent) {
        super.onReceive(c, intent);
        String a = intent.getAction();
        if (Cards.ACTION_ACT.equals(a)) {
            Cards.handle(c, intent);
        } else if (Cards.ACTION_TICK.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(a) || Intent.ACTION_BOOT_COMPLETED.equals(a)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a) || Intent.ACTION_DATE_CHANGED.equals(a)) {
            final PendingResult pr = goAsync();
            new Thread(new Runnable() {
                @Override public void run() {
                    try { Sensors.refresh(c); } catch (Exception ignored) {}
                    Cards.updateAll(c);
                    pr.finish();
                }
            }).start();
        }
    }
}
